import type {
  AccountItem,
  CoverDate,
  FlowItem,
  FlowScenarioConfig,
  NetWorthCategoryConfig,
  NetWorthPoint,
} from './schema';

export function ordinalSuffix(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  switch (day % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
}

export function formatCoverDateParts(date: CoverDate | string): {
  prefix: string;
  sup?: string;
  suffix?: string;
} {
  if (typeof date === 'string') {
    return { prefix: date };
  }
  return {
    prefix: `${date.month} ${date.day}`,
    sup: ordinalSuffix(date.day),
    suffix: `, ${date.year}`,
  };
}

export function formatCurrency(
  value: number,
  options?: { decimals?: number; showSign?: boolean }
): string {
  const decimals = options?.decimals ?? 0;
  const showSign = options?.showSign ?? false;
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  if (value < 0) return `-${formatted}`;
  if (showSign && value > 0) return `+${formatted}`;
  return formatted;
}

export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${Math.round(abs / 1_000)}K`;
  }
  return `${sign}$${Math.round(abs)}`;
}

export function parseDateUTC(input: string): Date {
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(input.trim());
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  }
  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input.trim());
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  }
  return new Date(input);
}

export function formatShortDate(date: Date): string {
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`;
}

export function formatMonthDay(date: Date): string {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function formatMonthDayYear(date: Date): string {
  return `${formatMonthDay(date)}, ${date.getUTCFullYear()}`;
}

// =========================================================
// Sankey / Flow Graph Calculation
// =========================================================

export interface FlowGraphNode {
  id: string;
  label: string;
  value: number;
  color: string;
  column: number;
  shareOfIncome: number;
  parentLabel?: string;
  shareOfParent?: number;
  isAutoRemainder?: boolean;
}

export interface FlowGraphLink {
  source: string;
  target: string;
  value: number;
  color: string;
}

export interface FlowGraphResult {
  nodes: FlowGraphNode[];
  links: FlowGraphLink[];
  totalIncome: number;
  totalOutflows: number;
  imbalance: number;
}

const DEFAULT_INCOME_COLORS = ['#6EB5C0', '#8AC7B4', '#A8D8B9', '#5CAFC8'];
const DEFAULT_OUTFLOW_COLORS = [
  '#52C48D',
  '#7096AD',
  '#5CAFC8',
  '#E5CA73',
  '#8CA6C9',
  '#DF9671',
  '#78D6B8',
  '#A79FD6',
  '#B5CC6F',
  '#D9827B',
  '#C99A6B',
  '#9BD3D4',
  '#6DD19C',
];

function sumExplicitLeaves(items: FlowItem[]): { sum: number; remainderCount: number } {
  let sum = 0;
  let remainderCount = 0;
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      const sub = sumExplicitLeaves(item.children);
      sum += sub.sum;
      remainderCount += sub.remainderCount;
    } else if (item.autoRemainder) {
      remainderCount += 1;
    } else {
      sum += item.amount ?? 0;
    }
  }
  return { sum, remainderCount };
}

interface ResolvedFlowItem {
  id: string;
  label: string;
  amount: number;
  color: string;
  isAutoRemainder: boolean;
  children: ResolvedFlowItem[];
}

export function computeFlowGraph(scenario: FlowScenarioConfig): FlowGraphResult {
  const totalIncome = scenario.incomes.reduce((acc, inc) => acc + inc.amount, 0);
  const { sum: explicitOutflowSum, remainderCount } = sumExplicitLeaves(scenario.outflows);
  const remainderAmount = remainderCount === 1 ? Math.max(0, totalIncome - explicitOutflowSum) : 0;

  let colorIdx = 0;
  let autoId = 0;

  const resolveItems = (items: FlowItem[], prefix: string, parentColor?: string): ResolvedFlowItem[] =>
    items.map((item, idx) => {
      const id = item.id ?? `${prefix}-${autoId++}-${item.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      const baseColor = item.color ?? parentColor ?? DEFAULT_OUTFLOW_COLORS[(colorIdx + idx) % DEFAULT_OUTFLOW_COLORS.length];
      if (!item.color && !parentColor) {
        colorIdx += 1;
      }

      if (item.children && item.children.length > 0) {
        const children = resolveItems(item.children, id, baseColor);
        const childSum = children.reduce((acc, c) => acc + c.amount, 0);
        return {
          id,
          label: item.label,
          amount: childSum,
          color: baseColor,
          isAutoRemainder: false,
          children,
        };
      }

      const amount = item.autoRemainder && remainderCount === 1 ? remainderAmount : (item.amount ?? 0);
      return {
        id,
        label: item.label,
        amount,
        color: baseColor,
        isAutoRemainder: Boolean(item.autoRemainder),
        children: [],
      };
    });

  const resolvedOutflows = resolveItems(scenario.outflows, 'out');
  const totalOutflows = resolvedOutflows.reduce((acc, item) => acc + item.amount, 0);
  const hasDepth3 = resolvedOutflows.some((item) => item.children.length > 0);

  const nodes: FlowGraphNode[] = [];
  const links: FlowGraphLink[] = [];

  const totalId = '__total_income__';
  const totalLabel = scenario.totalNodeLabel ?? 'Total Income';
  const totalColor = scenario.totalNodeColor ?? '#C6F0AE';

  // Column 0: Incomes
  scenario.incomes.forEach((inc, idx) => {
    const id = `inc-${idx}-${inc.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const color = inc.color ?? DEFAULT_INCOME_COLORS[idx % DEFAULT_INCOME_COLORS.length];
    nodes.push({
      id,
      label: inc.label,
      value: inc.amount,
      color,
      column: 0,
      shareOfIncome: totalIncome > 0 ? inc.amount / totalIncome : 0,
    });
    links.push({
      source: id,
      target: totalId,
      value: inc.amount,
      color,
    });
  });

  // Column 1: Total Income
  nodes.push({
    id: totalId,
    label: totalLabel,
    value: totalIncome,
    color: totalColor,
    column: 1,
    shareOfIncome: 1,
  });

  // Column 2 & 3 (recursive)
  const emitOutflows = (items: ResolvedFlowItem[], sourceId: string, depth: number, parent?: ResolvedFlowItem) => {
    items.forEach((item) => {
      if (item.amount <= 0) return;
      nodes.push({
        id: item.id,
        label: item.label,
        value: item.amount,
        color: item.color,
        column: depth,
        shareOfIncome: totalIncome > 0 ? item.amount / totalIncome : 0,
        parentLabel: parent?.label,
        shareOfParent: parent && parent.amount > 0 ? item.amount / parent.amount : undefined,
        isAutoRemainder: item.isAutoRemainder,
      });
      links.push({
        source: sourceId,
        target: item.id,
        value: item.amount,
        color: item.color,
      });
      if (item.children.length > 0) {
        emitOutflows(item.children, item.id, depth + 1, item);
      }
    });
  };

  emitOutflows(resolvedOutflows, totalId, 2);

  // If the graph has depth 3 nodes, leaf nodes in column 2 stay in column 2 or align nicely in SankeyChart.
  void hasDepth3;

  return {
    nodes,
    links,
    totalIncome,
    totalOutflows,
    imbalance: totalIncome - totalOutflows,
  };
}

// =========================================================
// Net Worth Stats & Breakdown Calculations
// =========================================================

export interface NetWorthStats {
  points: { date: Date; rawDate: string; value: number }[];
  startValue: number;
  latestValue: number;
  periodDelta: number;
  dayCount: number;
  lastStepDelta: number;
  startDateLabel: string;
  endDateLabel: string;
  minValue: number;
  maxValue: number;
}

export function computeNetWorthStats(history: NetWorthPoint[]): NetWorthStats {
  if (history.length === 0) {
    return {
      points: [],
      startValue: 0,
      latestValue: 0,
      periodDelta: 0,
      dayCount: 0,
      lastStepDelta: 0,
      startDateLabel: '',
      endDateLabel: '',
      minValue: 0,
      maxValue: 0,
    };
  }

  const points = history
    .map((pt) => ({
      date: parseDateUTC(pt.date),
      rawDate: pt.date,
      value: pt.value,
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const first = points[0];
  const last = points[points.length - 1];
  const prev = points.length >= 2 ? points[points.length - 2] : first;
  const msPerDay = 86_400_000;
  // Inclusive day count matching Empower dashboard (e.g. Jul 1 to Dec 31 = 184 days)
  const dayCount = Math.round((last.date.getTime() - first.date.getTime()) / msPerDay) + 1;

  let minValue = points[0].value;
  let maxValue = points[0].value;
  for (const p of points) {
    if (p.value < minValue) minValue = p.value;
    if (p.value > maxValue) maxValue = p.value;
  }

  return {
    points,
    startValue: first.value,
    latestValue: last.value,
    periodDelta: last.value - first.value,
    dayCount,
    lastStepDelta: last.value - prev.value,
    startDateLabel: formatShortDate(first.date),
    endDateLabel: formatShortDate(last.date),
    minValue,
    maxValue,
  };
}

export interface NetWorthBreakdownSlice {
  id: string;
  label: string;
  color: string;
  value: number;
  percentage: number;
  accountCount: number;
}

export interface NetWorthBreakdownResult {
  slices: NetWorthBreakdownSlice[];
  total: number;
}

export function computeNetWorthBreakdown(
  accounts: AccountItem[],
  categories: NetWorthCategoryConfig[]
): NetWorthBreakdownResult {
  const rawSlices = categories.map((cat) => {
    const matching = accounts.filter((a) => a.category === cat.id);
    const accountsSum = matching.reduce((acc, a) => acc + a.balance, 0);
    const value = accountsSum + (cat.extraAmount ?? 0);
    return {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      value,
      accountCount: matching.length,
    };
  });

  const total = rawSlices.reduce((acc, s) => acc + s.value, 0);
  return {
    total,
    slices: rawSlices.map((s) => ({
      ...s,
      percentage: total > 0 ? s.value / total : 0,
    })),
  };
}
