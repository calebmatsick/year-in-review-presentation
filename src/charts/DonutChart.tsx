import { useMemo, useState } from 'react';
import { computeNetWorthBreakdown, formatCurrency } from '../data/calculations';
import type { AccountItem, NetWorthCategoryConfig } from '../data/schema';

interface DonutChartProps {
  accounts: AccountItem[];
  categories: NetWorthCategoryConfig[];
}

const SIZE = 416;
const CX = SIZE / 2;
const CY = SIZE / 2;
const OUTER_R = 192;
const INNER_R = 148;

function polar(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function donutArcPath(startAngle: number, endAngle: number, outerR: number, innerR: number): string {
  const sweep = endAngle - startAngle;
  const largeArc = sweep > Math.PI ? 1 : 0;
  const p1 = polar(CX, CY, outerR, startAngle);
  const p2 = polar(CX, CY, outerR, endAngle);
  const p3 = polar(CX, CY, innerR, endAngle);
  const p4 = polar(CX, CY, innerR, startAngle);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export function DonutChart({ accounts, categories }: DonutChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const breakdown = useMemo(
    () => computeNetWorthBreakdown(accounts, categories),
    [accounts, categories]
  );

  const arcs = useMemo(() => {
    let cursor = -Math.PI / 2; // Start at 12 o'clock clockwise
    return breakdown.slices.map((slice) => {
      const sweep = slice.percentage * Math.PI * 2;
      const start = cursor;
      const end = cursor + Math.max(0.001, sweep);
      cursor = end;
      return {
        ...slice,
        start,
        end,
      };
    });
  }, [breakdown]);

  const activeSlice = activeId ? arcs.find((a) => a.id === activeId) ?? null : null;

  return (
    <div className="donut-wrap">
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Net worth breakdown totaling ${formatCurrency(breakdown.total)}`}
      >
        {arcs.map((arc) => {
          const isActive = activeId === arc.id;
          const isDimmed = activeId !== null && !isActive;
          const outer = isActive ? OUTER_R + 7 : OUTER_R;
          return (
            <path
              key={arc.id}
              d={donutArcPath(arc.start, arc.end, outer, INNER_R)}
              fill={arc.color}
              stroke="var(--slide-card-bg)"
              strokeWidth={4.5}
              fillOpacity={isDimmed ? 0.45 : 1}
              style={{
                cursor: 'pointer',
                transition: 'all 180ms ease',
              }}
              onMouseEnter={() => setActiveId(arc.id)}
              onMouseLeave={() => setActiveId(null)}
            />
          );
        })}

        {/* Center readout appears crisply on hover while keeping hollow look when idle */}
        {activeSlice && (
          <g style={{ pointerEvents: 'none', textAnchor: 'middle' }}>
            <text
              x={CX}
              y={CY - 22}
              fill="var(--chart-highlight)"
              fontSize={22}
              fontWeight={600}
              fontFamily="var(--font-display)"
            >
              {activeSlice.label}
            </text>
            <text
              x={CX}
              y={CY + 14}
              fill="var(--chart-label)"
              fontSize={32}
              fontWeight={600}
              fontFamily="var(--font-body)"
            >
              {formatCurrency(activeSlice.value)}
            </text>
            <text
              x={CX}
              y={CY + 44}
              fill="var(--slide-muted)"
              fontSize={20}
              fontWeight={500}
            >
              {(activeSlice.percentage * 100).toFixed(1)}% of total
            </text>
          </g>
        )}
      </svg>

      <div className="donut-legend">
        {breakdown.slices.map((slice) => (
          <div
            key={slice.id}
            className="donut-legend__item"
            style={{ opacity: activeId && activeId !== slice.id ? 0.48 : 1 }}
            onMouseEnter={() => setActiveId(slice.id)}
            onMouseLeave={() => setActiveId(null)}
          >
            <span className="donut-legend__swatch" style={{ background: slice.color }} />
            <span>{slice.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
