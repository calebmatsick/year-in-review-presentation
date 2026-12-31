import { useMemo, useState } from 'react';
import {
  computeNetWorthStats,
  formatCompactCurrency,
  formatCurrency,
  formatMonthDayYear,
} from '../data/calculations';
import type { NetWorthPoint } from '../data/schema';

interface NetWorthAreaChartProps {
  accountLabel?: string;
  history: NetWorthPoint[];
  screenshotSrc?: string;
}

const SVG_W = 1040;
const SVG_H = 385;
const PAD = { top: 20, right: 72, bottom: 34, left: 10 };

export function NetWorthAreaChart({
  accountLabel = 'ALL ACCOUNTS',
  history,
  screenshotSrc,
}: NetWorthAreaChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const stats = useMemo(() => computeNetWorthStats(history), [history]);

  const { areaPath, linePath, ticks, coords, yMin, yMax } = useMemo(() => {
    if (stats.points.length === 0) {
      return { areaPath: '', linePath: '', ticks: [] as number[], coords: [] as { x: number; y: number }[], yMin: 0, yMax: 1 };
    }

    const span = Math.max(10_000, stats.maxValue - stats.minValue);
    const step = span > 200_000 ? 50_000 : span > 80_000 ? 20_000 : 10_000;
    const minTick = Math.floor((stats.minValue - span * 0.1) / step) * step;
    const maxTick = Math.ceil((stats.maxValue + span * 0.08) / step) * step;

    const tickList: number[] = [];
    for (let v = minTick; v <= maxTick; v += step) {
      tickList.push(v);
    }

    const plotW = SVG_W - PAD.left - PAD.right;
    const plotH = SVG_H - PAD.top - PAD.bottom;
    const firstT = stats.points[0].date.getTime();
    const lastT = stats.points[stats.points.length - 1].date.getTime();
    const tSpan = Math.max(1, lastT - firstT);

    const pts = stats.points.map((p) => {
      const x = PAD.left + ((p.date.getTime() - firstT) / tSpan) * plotW;
      const y = PAD.top + (1 - (p.value - minTick) / (maxTick - minTick)) * plotH;
      return { x, y };
    });

    const lPath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baseY = PAD.top + plotH;
    const aPath = `${lPath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`;

    return {
      areaPath: aPath,
      linePath: lPath,
      ticks: tickList,
      coords: pts,
      yMin: minTick,
      yMax: maxTick,
    };
  }, [stats]);

  if (screenshotSrc) {
    return (
      <div className="nw-card" style={{ padding: 14, justifyContent: 'center' }}>
        <img
          src={screenshotSrc}
          alt="Net worth history chart"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    );
  }

  const plotH = SVG_H - PAD.top - PAD.bottom;
  const activePoint = hoverIdx !== null ? stats.points[hoverIdx] : null;
  const activeCoord = hoverIdx !== null ? coords[hoverIdx] : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (coords.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * SVG_W;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - relX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  return (
    <div className="nw-card">
      <div className="nw-card__header">
        <div className="nw-card__left">
          <div className="nw-card__eyebrow">{accountLabel}</div>
          <div className="nw-card__delta-row">
            <span className="nw-card__days">{stats.dayCount} days</span>
            <span
              className={
                stats.periodDelta < 0 ? 'nw-card__delta nw-card__delta--neg' : 'nw-card__delta'
              }
            >
              {formatCurrency(stats.periodDelta, { showSign: true })}
            </span>
          </div>
        </div>

        <div className="nw-card__right">
          <div className="nw-card__total-col">
            <div className="nw-card__total">
              {formatCurrency(stats.latestValue, { decimals: 2 })}
            </div>
            <div className="nw-card__day-change">
              1-day change{' '}
              <strong className={stats.lastStepDelta < 0 ? 'is-neg' : undefined}>
                {formatCurrency(stats.lastStepDelta, { showSign: true })}
              </strong>
            </div>
          </div>

          <div className="nw-card__range-pill">
            From <strong>{stats.startDateLabel}</strong> to <strong>{stats.endDateLabel}</strong>
          </div>
        </div>
      </div>

      <div className="nw-card__chart-wrap">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{ width: '100%', height: '100%', display: 'block', cursor: 'crosshair' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label={`Net worth over ${stats.dayCount} days ending at ${formatCurrency(stats.latestValue, { decimals: 2 })}`}
        >
          <defs>
            <linearGradient id="nw-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--nw-grad-top)', stopOpacity: 0.52 }} />
              <stop offset="55%" style={{ stopColor: 'var(--nw-grad-mid)', stopOpacity: 0.22 }} />
              <stop offset="100%" style={{ stopColor: 'var(--nw-grad-bot)', stopOpacity: 0.02 }} />
            </linearGradient>
          </defs>

          {/* Dotted horizontal gridlines & right-side Y-axis labels */}
          {ticks.map((tickVal) => {
            const y = PAD.top + (1 - (tickVal - yMin) / (yMax - yMin)) * plotH;
            return (
              <g key={tickVal}>
                <line
                  x1={PAD.left}
                  x2={SVG_W - PAD.right}
                  y1={y}
                  y2={y}
                  stroke="var(--chart-grid)"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                />
                <text
                  x={SVG_W - PAD.right + 12}
                  y={y + 4}
                  fill="var(--chart-axis)"
                  fontSize={13}
                  fontWeight={500}
                >
                  {formatCompactCurrency(tickVal)}
                </text>
              </g>
            );
          })}

          {/* Gradient area + crisp top stroke */}
          <path d={areaPath} fill="url(#nw-area-grad)" />
          <path d={linePath} fill="none" stroke="var(--nw-stroke)" strokeWidth={2.5} strokeLinejoin="round" />

          {/* Baseline */}
          <line
            x1={PAD.left}
            x2={SVG_W - PAD.right}
            y1={PAD.top + plotH}
            y2={PAD.top + plotH}
            stroke="var(--chart-baseline)"
            strokeWidth={1.5}
          />

          {/* Bottom start / end date labels */}
          <text x={PAD.left} y={SVG_H - 8} fill="var(--chart-axis)" fontSize={14} fontWeight={500}>
            {stats.startDateLabel}
          </text>
          <text
            x={SVG_W - PAD.right}
            y={SVG_H - 8}
            textAnchor="end"
            fill="var(--chart-axis)"
            fontSize={14}
            fontWeight={500}
          >
            {stats.endDateLabel}
          </text>

          {/* Interactive hover crosshair */}
          {activeCoord && (
            <g style={{ pointerEvents: 'none' }}>
              <line
                x1={activeCoord.x}
                x2={activeCoord.x}
                y1={PAD.top}
                y2={PAD.top + plotH}
                stroke="var(--nw-stroke)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                strokeOpacity={0.65}
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={6}
                fill="var(--nw-dot-fill)"
                stroke="var(--nw-dot-stroke)"
                strokeWidth={3}
              />
            </g>
          )}
        </svg>

        {activePoint && activeCoord && (
          <div
            className="chart-tooltip"
            style={{
              left: `${Math.min(82, Math.max(4, (activeCoord.x / SVG_W) * 100))}%`,
              top: 12,
              transform: activeCoord.x > SVG_W * 0.72 ? 'translateX(-100%)' : 'none',
            }}
          >
            <div className="chart-tooltip__title">{formatMonthDayYear(activePoint.date)}</div>
            <div>{formatCurrency(activePoint.value, { decimals: 2 })}</div>
          </div>
        )}
      </div>
    </div>
  );
}
