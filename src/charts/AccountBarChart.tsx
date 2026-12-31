import { useMemo, useState } from 'react';
import { formatCompactCurrency, formatCurrency } from '../data/calculations';
import type { AccountItem } from '../data/schema';

function roundedTopBarPath(x: number, y: number, w: number, h: number, r: number): string {
  const radius = Math.min(r, w / 2, h);
  if (radius <= 0) {
    return `M ${x} ${y + h} V ${y} H ${x + w} V ${y + h} Z`;
  }
  return [
    `M ${x} ${y + h}`,
    `V ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `H ${x + w - radius}`,
    `Q ${x + w} ${y} ${x + w} ${y + radius}`,
    `V ${y + h}`,
    'Z',
  ].join(' ');
}

interface AccountBarChartProps {
  accounts: AccountItem[];
  yAxisMax?: number;
  yAxisStep?: number;
}

const SVG_W = 1120;
const SVG_H = 425;
const PAD = { top: 20, right: 20, bottom: 40, left: 86 };

export function AccountBarChart({
  accounts,
  yAxisMax,
  yAxisStep,
}: AccountBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { maxVal, ticks, totalBalance } = useMemo(() => {
    const rawMax = accounts.reduce((m, a) => Math.max(m, a.balance), 0);
    const total = accounts.reduce((s, a) => s + a.balance, 0);
    const step = yAxisStep ?? (rawMax > 200_000 ? 50_000 : 20_000);
    const computedMax =
      yAxisMax ?? Math.max(step * 4, Math.ceil((rawMax * 1.12) / step) * step);
    const t: number[] = [];
    for (let v = 0; v <= computedMax; v += step) {
      t.push(v);
    }
    return { maxVal: computedMax, ticks: t, totalBalance: total };
  }, [accounts, yAxisMax, yAxisStep]);

  const plotW = SVG_W - PAD.left - PAD.right;
  const plotH = SVG_H - PAD.top - PAD.bottom;
  const slotW = accounts.length > 0 ? plotW / accounts.length : plotW;
  const barW = Math.min(72, slotW * 0.78);

  const activeAccount = hoveredIdx !== null ? accounts[hoveredIdx] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', position: 'relative' }}>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{ width: '100%', height: '100%', display: 'block' }}
          role="img"
          aria-label="Account breakdown bar chart"
        >
          {/* Subtle horizontal gridlines & compact Y ticks */}
          {ticks.map((tick) => {
            const y = PAD.top + (1 - tick / maxVal) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={SVG_W - PAD.right}
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? 'var(--chart-baseline)' : 'var(--chart-grid)'}
                  strokeWidth={tick === 0 ? 1.5 : 1}
                  strokeDasharray={tick === 0 ? undefined : '3 4'}
                />
                <text
                  x={PAD.left - 16}
                  y={y + 5}
                  textAnchor="end"
                  fill="var(--chart-axis)"
                  fontSize={14}
                  fontWeight={500}
                >
                  {formatCompactCurrency(tick)}
                </text>
              </g>
            );
          })}

          {/* Bars with subtly rounded top corners */}
          {accounts.map((acct, idx) => {
            const barH = Math.max(2, (acct.balance / maxVal) * plotH);
            const x = PAD.left + idx * slotW + (slotW - barW) / 2;
            const y = PAD.top + plotH - barH;
            const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
            return (
              <g
                key={acct.name}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <path
                  d={roundedTopBarPath(x, y, barW, barH, 5)}
                  fill={acct.color}
                  fillOpacity={isDimmed ? 0.35 : 1}
                  style={{ transition: 'fill-opacity 150ms ease' }}
                />
                {hoveredIdx === idx && (
                  <text
                    x={x + barW / 2}
                    y={Math.max(14, y - 8)}
                    textAnchor="middle"
                    fill="var(--chart-highlight)"
                    fontSize={14}
                    fontWeight={600}
                  >
                    {formatCurrency(acct.balance)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Subtle X-axis label */}
          <text
            x={PAD.left + plotW / 2}
            y={SVG_H - 12}
            textAnchor="middle"
            fill="var(--chart-axis-muted)"
            fontSize={14}
            fontWeight={500}
          >
            Accounts
          </text>
        </svg>

        {activeAccount && hoveredIdx !== null && (
          <div
            className="chart-tooltip"
            style={{
              left: `${((PAD.left + hoveredIdx * slotW + slotW / 2) / SVG_W) * 100}%`,
              top: 6,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="chart-tooltip__title">{activeAccount.name}</div>
            <div>{formatCurrency(activeAccount.balance)}</div>
            <div style={{ color: 'var(--chart-tooltip-muted)', fontSize: 12 }}>
              {totalBalance > 0 ? ((activeAccount.balance / totalBalance) * 100).toFixed(1) : '0.0'}% of total accounts
            </div>
          </div>
        )}
      </div>

      {/* Multi-row centered legend matching Slide 8 */}
      <div className="bar-legend">
        {accounts.map((acct, idx) => (
          <div
            key={acct.name}
            className="bar-legend__item"
            style={{ opacity: hoveredIdx !== null && hoveredIdx !== idx ? 0.42 : 1 }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <span className="bar-legend__swatch" style={{ background: acct.color }} />
            <span>{acct.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
