import { useMemo, useState } from 'react';
import {
  sankey,
  sankeyLinkHorizontal,
  type SankeyGraph,
  type SankeyLink as D3SankeyLink,
  type SankeyNode as D3SankeyNode,
} from 'd3-sankey';
import { computeFlowGraph, formatCurrency } from '../data/calculations';
import type { FlowScenarioConfig } from '../data/schema';

interface NodeExtra {
  id: string;
  label: string;
  color: string;
  column: number;
  amount: number;
  shareOfIncome: number;
  parentLabel?: string;
  shareOfParent?: number;
  isAutoRemainder?: boolean;
}

interface LinkExtra {
  color: string;
}

type SNode = D3SankeyNode<NodeExtra, LinkExtra>;
type SLink = D3SankeyLink<NodeExtra, LinkExtra>;

interface SankeyChartProps {
  scenario: FlowScenarioConfig;
}

const VIEW_W = 1020;
const VIEW_H = 626;
const MARGIN = { top: 18, right: 292, bottom: 18, left: 162 };

/**
 * Gently pushes label Y-centers apart so stacked labels/pills never collide,
 * while staying centered on their nodes whenever space allows.
 */
function spreadLabelPositions(
  nodes: SNode[],
  minGap: number,
  minY: number,
  maxY: number
): Map<string, number> {
  const sorted = [...nodes].sort((a, b) => ((a.y0 ?? 0) + (a.y1 ?? 0)) / 2 - ((b.y0 ?? 0) + (b.y1 ?? 0)) / 2);
  const ys = sorted.map((n) => ((n.y0 ?? 0) + (n.y1 ?? 0)) / 2);

  // Forward pass: push overlapping items downward
  for (let i = 1; i < ys.length; i++) {
    if (ys[i] - ys[i - 1] < minGap) {
      ys[i] = ys[i - 1] + minGap;
    }
  }

  // Clamp bottom and backward pass: push upward if last item overflows
  if (ys.length > 0 && ys[ys.length - 1] > maxY) {
    ys[ys.length - 1] = maxY;
    for (let i = ys.length - 2; i >= 0; i--) {
      if (ys[i + 1] - ys[i] < minGap) {
        ys[i] = ys[i + 1] - minGap;
      }
    }
  }

  // Clamp top and one more forward pass if needed
  if (ys.length > 0 && ys[0] < minY) {
    ys[0] = minY;
    for (let i = 1; i < ys.length; i++) {
      if (ys[i] - ys[i - 1] < minGap) {
        ys[i] = ys[i - 1] + minGap;
      }
    }
  }

  const map = new Map<string, number>();
  sorted.forEach((n, i) => map.set(n.id, ys[i]));
  return map;
}

export function SankeyChart({ scenario }: SankeyChartProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredLinkIdx, setHoveredLinkIdx] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  const { layout, totalIncome, labelYMap } = useMemo(() => {
    const graphData = computeFlowGraph(scenario);
    const maxCol = Math.max(...graphData.nodes.map((n) => n.column), 2);
    const col3Count = graphData.nodes.filter((n) => n.column === 3).length;
    const nodePadding = col3Count > 10 ? 15 : col3Count > 6 ? 18 : 20;

    const nodes: NodeExtra[] = graphData.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      color: n.color,
      column: n.column,
      amount: n.value,
      shareOfIncome: n.shareOfIncome,
      parentLabel: n.parentLabel,
      shareOfParent: n.shareOfParent,
      isAutoRemainder: n.isAutoRemainder,
    }));

    const links = graphData.links.map((l) => ({
      source: l.source,
      target: l.target,
      value: l.value,
      color: l.color,
    }));

    const generator = sankey<NodeExtra, LinkExtra>()
      .nodeId((d) => d.id)
      .nodeAlign((node) => Math.min(node.column, maxCol))
      .nodeWidth(18)
      .nodePadding(nodePadding)
      .nodeSort(() => 0)
      .extent([
        [MARGIN.left, MARGIN.top + 8],
        [VIEW_W - MARGIN.right, VIEW_H - MARGIN.bottom - 8],
      ]);

    const computed: SankeyGraph<NodeExtra, LinkExtra> = generator({
      nodes: nodes.map((n) => ({ ...n })),
      links: links.map((l) => ({ ...l })),
    });

    // Vertically spread columns cleanly & preserve exact config order within each column
    const innerH = VIEW_H - MARGIN.top - MARGIN.bottom - 16;
    const totalColSpan = VIEW_W - MARGIN.left - MARGIN.right - 18;
    const colStep = maxCol > 0 ? totalColSpan / maxCol : 0;

    // Force exact X positions for crisp column alignment
    for (const node of computed.nodes) {
      node.x0 = MARGIN.left + node.column * colStep;
      node.x1 = node.x0 + 18;
    }

    const byCol = new Map<number, SNode[]>();
    for (const node of computed.nodes) {
      const list = byCol.get(node.column) ?? [];
      list.push(node);
      byCol.set(node.column, list);
    }

    // Spread column 3 nodes cleanly so labels stay aligned right next to their bars
    const col3 = byCol.get(3);
    if (col3 && col3.length > 0) {
      col3.sort((a, b) => (a.y0 ?? 0) - (b.y0 ?? 0));
      const minStep = 40;
      let cursorY = MARGIN.top + 8;
      for (const n of col3) {
        const h = Math.max(4, (n.y1 ?? 0) - (n.y0 ?? 0));
        if ((n.y0 ?? 0) < cursorY) {
          n.y0 = cursorY;
          n.y1 = cursorY + h;
        }
        cursorY = (n.y1 ?? 0) + Math.max(10, minStep - h);
      }
      const last = col3[col3.length - 1];
      const maxEnd = VIEW_H - MARGIN.bottom - 8;
      if ((last.y1 ?? 0) > maxEnd) {
        const overflow = (last.y1 ?? 0) - maxEnd;
        const firstY = col3[0].y0 ?? 0;
        const shiftUp = Math.min(overflow, Math.max(0, firstY - (MARGIN.top + 8)));
        for (const n of col3) {
          n.y0 = (n.y0 ?? 0) - shiftUp;
          n.y1 = (n.y1 ?? 0) - shiftUp;
        }
      }
      if ((last.y1 ?? 0) > maxEnd) {
        const totalHeights = col3.reduce((acc, n) => acc + Math.max(4, (n.y1 ?? 0) - (n.y0 ?? 0)), 0);
        const gap = Math.max(8, (innerH - totalHeights) / Math.max(1, col3.length - 1));
        let y = MARGIN.top + 8;
        for (const n of col3) {
          const h = Math.max(4, (n.y1 ?? 0) - (n.y0 ?? 0));
          n.y0 = y;
          n.y1 = y + h;
          y += h + gap;
        }
      }
    }

    // Recompute link vertical offsets after any node Y adjustment
    generator.update(computed);

    // Compute collision-free label Y positions for every column
    const yPositions = new Map<string, number>();
    const minCenter = MARGIN.top + 14;
    const maxCenter = VIEW_H - MARGIN.bottom - 14;

    const col0 = byCol.get(0) ?? [];
    for (const [id, y] of spreadLabelPositions(col0, 44, minCenter, maxCenter)) yPositions.set(id, y);

    const col1 = byCol.get(1) ?? [];
    for (const [id, y] of spreadLabelPositions(col1, 60, minCenter + 12, maxCenter - 12)) yPositions.set(id, y);

    const col2 = byCol.get(2) ?? [];
    for (const [id, y] of spreadLabelPositions(col2, 46, minCenter + 8, maxCenter - 8)) yPositions.set(id, y);

    const col3List = byCol.get(3) ?? [];
    for (const [id, y] of spreadLabelPositions(col3List, 38, minCenter, maxCenter)) yPositions.set(id, y);

    return { layout: computed, totalIncome: graphData.totalIncome, labelYMap: yPositions };
  }, [scenario]);

  const linkPath = sankeyLinkHorizontal<NodeExtra, LinkExtra>();

  const activeNode = hoveredNodeId
    ? layout.nodes.find((n) => n.id === hoveredNodeId) ?? null
    : null;
  const activeLink = hoveredLinkIdx !== null ? layout.links[hoveredLinkIdx] ?? null : null;

  const isLinkHighlighted = (link: SLink, idx: number) => {
    if (hoveredLinkIdx !== null) return idx === hoveredLinkIdx;
    if (hoveredNodeId) {
      const s = link.source as SNode;
      const t = link.target as SNode;
      return s.id === hoveredNodeId || t.id === hoveredNodeId;
    }
    return false;
  };

  const anyHover = hoveredNodeId !== null || hoveredLinkIdx !== null;

  return (
    <div
      style={{ position: 'relative', width: '100%', height: '100%' }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => {
        setHoveredNodeId(null);
        setHoveredLinkIdx(null);
        setMousePos(null);
      }}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label={`${scenario.titleLines.join(' ')} Sankey flow diagram`}
      >
        {/* Ribbon links */}
        <g fill="none">
          {layout.links.map((link, idx) => {
            const d = linkPath(link) ?? '';
            const highlighted = isLinkHighlighted(link, idx);
            const opacity = anyHover
              ? highlighted
                ? 'var(--sankey-ribbon-hover-opacity, 0.78)'
                : 'var(--sankey-ribbon-dim-opacity, 0.12)'
              : 'var(--sankey-ribbon-opacity, 0.42)';
            return (
              <path
                key={idx}
                d={d}
                stroke={link.color}
                strokeWidth={Math.max(1.5, link.width ?? 1)}
                style={{
                  strokeOpacity: opacity,
                  transition: 'stroke-opacity 150ms ease',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => {
                  setHoveredLinkIdx(idx);
                  setHoveredNodeId(null);
                }}
                onMouseLeave={() => setHoveredLinkIdx(null)}
              />
            );
          })}
        </g>

        {/* Nodes */}
        <g>
          {layout.nodes.map((node) => {
            const x = node.x0 ?? 0;
            const y = node.y0 ?? 0;
            const w = Math.max(10, (node.x1 ?? 0) - x);
            const h = Math.max(3, (node.y1 ?? 0) - y);
            const isDimmed =
              hoveredNodeId !== null &&
              hoveredNodeId !== node.id &&
              !layout.links.some((l) => {
                const s = l.source as SNode;
                const t = l.target as SNode;
                return (
                  (s.id === hoveredNodeId && t.id === node.id) ||
                  (t.id === hoveredNodeId && s.id === node.id)
                );
              });

            return (
              <rect
                key={node.id}
                x={x}
                y={y}
                width={w}
                height={h}
                rx={3}
                fill={node.color}
                fillOpacity={isDimmed ? 0.32 : 1}
                style={{ transition: 'fill-opacity 150ms ease', cursor: 'pointer' }}
                onMouseEnter={() => {
                  setHoveredNodeId(node.id);
                  setHoveredLinkIdx(null);
                }}
                onMouseLeave={() => setHoveredNodeId(null)}
              />
            );
          })}
        </g>

        {/* Labels */}
        <g style={{ pointerEvents: 'none', fontFamily: 'var(--font-body)' }}>
          {layout.nodes.map((node) => {
            const x0 = node.x0 ?? 0;
            const x1 = node.x1 ?? 0;
            const nodeMidY = ((node.y0 ?? 0) + (node.y1 ?? 0)) / 2;
            const midY = labelYMap.get(node.id) ?? nodeMidY;
            const formattedVal = formatCurrency(node.amount);

            if (node.column === 0) {
              return (
                <g key={`${node.id}-lbl`} transform={`translate(${x0 - 12}, ${midY})`}>
                  <text
                    textAnchor="end"
                    y={-2}
                    fill="var(--chart-label)"
                    fontSize={16}
                    fontWeight={500}
                  >
                    {node.label}
                  </text>
                  <text
                    textAnchor="end"
                    y={16}
                    fill="var(--chart-value)"
                    fontSize={15}
                    fontWeight={600}
                  >
                    {formattedVal}
                  </text>
                </g>
              );
            }

            if (node.column === 1) {
              // Pill behind Total Income label for crisp legibility over thick ribbons
              const labelW = Math.max(122, node.label.length * 10.5 + 24);
              return (
                <g key={`${node.id}-lbl`} transform={`translate(${(x0 + x1) / 2}, ${midY})`}>
                  <rect
                    x={-labelW / 2}
                    y={-28}
                    width={labelW}
                    height={54}
                    rx={8}
                    fill="var(--chart-pill-bg)"
                    stroke="var(--chart-pill-stroke)"
                    strokeWidth={1}
                  />
                  <text
                    textAnchor="middle"
                    y={-6}
                    fill="var(--chart-pill-title)"
                    fontSize={16}
                    fontWeight={600}
                  >
                    {node.label}
                  </text>
                  <text
                    textAnchor="middle"
                    y={16}
                    fill="var(--chart-pill-value)"
                    fontSize={16}
                    fontWeight={700}
                  >
                    {formattedVal}
                  </text>
                </g>
              );
            }

            if (node.column === 2) {
              // Label positioned just to the right of column 2 bar with subtle pill backing
              const textLen = Math.max(node.label.length, formattedVal.length);
              const pillW = Math.max(82, textLen * 8.4 + 16);
              return (
                <g key={`${node.id}-lbl`}>
                  {Math.abs(midY - nodeMidY) > 6 && (
                    <line
                      x1={x1}
                      y1={nodeMidY}
                      x2={x1 + 8}
                      y2={midY}
                      stroke="var(--chart-leader-line)"
                      strokeWidth={1}
                    />
                  )}
                  <g transform={`translate(${x1 + 10}, ${midY})`}>
                    <rect
                      x={-4}
                      y={-19}
                      width={pillW}
                      height={38}
                      rx={6}
                      fill="var(--chart-pill-bg)"
                      stroke="var(--chart-pill-stroke)"
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="start"
                      y={-3}
                      fill="var(--chart-pill-title)"
                      fontSize={14}
                      fontWeight={600}
                    >
                      {node.label}
                    </text>
                    <text
                      textAnchor="start"
                      y={13}
                      fill="var(--chart-pill-value)"
                      fontSize={13}
                      fontWeight={600}
                    >
                      {formattedVal}
                    </text>
                  </g>
                </g>
              );
            }

            // Column 3 leaf labels on the right edge (full text with responsive font sizing)
            const labelFontSize = node.label.length > 30 ? 12 : 13.5;
            const displayLabel =
              node.label.length > 44 ? `${node.label.slice(0, 42)}…` : node.label;
            return (
              <g key={`${node.id}-lbl`} transform={`translate(${x1 + 10}, ${midY})`}>
                <text
                  textAnchor="start"
                  y={-2}
                  fill="var(--chart-label)"
                  fontSize={labelFontSize}
                  fontWeight={500}
                >
                  {displayLabel}
                </text>
                <text
                  textAnchor="start"
                  y={13}
                  fill="var(--chart-value-muted)"
                  fontSize={12.5}
                  fontWeight={600}
                >
                  {formattedVal}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Interactive tooltip */}
      {mousePos && (activeNode || activeLink) && (
        <div
          className="chart-tooltip"
          style={{
            left: Math.min(mousePos.x + 14, 720),
            top: Math.max(8, mousePos.y - 54),
          }}
        >
          {activeNode && (
            <>
              <div className="chart-tooltip__title">
                {activeNode.label}
                {activeNode.isAutoRemainder ? ' (auto-balanced)' : ''}
              </div>
              <div>{formatCurrency(activeNode.amount)}</div>
              <div style={{ color: 'var(--chart-tooltip-muted)', fontSize: 12 }}>
                {(activeNode.shareOfIncome * 100).toFixed(1)}% of total income
                {activeNode.parentLabel && activeNode.shareOfParent !== undefined
                  ? ` · ${(activeNode.shareOfParent * 100).toFixed(1)}% of ${activeNode.parentLabel}`
                  : ''}
              </div>
            </>
          )}
          {activeLink && (
            <>
              <div className="chart-tooltip__title">
                {(activeLink.source as SNode).label} → {(activeLink.target as SNode).label}
              </div>
              <div>{formatCurrency(activeLink.value)}</div>
              <div style={{ color: 'var(--chart-tooltip-muted)', fontSize: 12 }}>
                {totalIncome > 0 ? ((activeLink.value / totalIncome) * 100).toFixed(1) : '0.0'}% of total income
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
