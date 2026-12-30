import { describe, expect, it } from 'vitest';
import {
  computeFlowGraph,
  computeNetWorthBreakdown,
  computeNetWorthStats,
  formatCoverDateParts,
  ordinalSuffix,
} from './calculations';
import type { AccountItem, FlowScenarioConfig, NetWorthCategoryConfig } from './schema';

const SHARED_BUDGET = [
  { label: 'Shopping & Home', amount: 10000 },
  { label: 'Travel & Getaways', amount: 6000 },
  { label: 'Groceries', amount: 5000 },
  { label: 'Coffee', amount: 500 },
  { label: 'Dining Out', amount: 3000 },
  { label: 'Charity', amount: 1500 },
  { label: 'Fitness', amount: 1200 },
  { label: 'Subscriptions & Phone', amount: 2800 },
];

describe('ordinalSuffix & formatCoverDateParts', () => {
  it('handles standard and teen ordinal suffixes', () => {
    expect(ordinalSuffix(1)).toBe('st');
    expect(ordinalSuffix(2)).toBe('nd');
    expect(ordinalSuffix(3)).toBe('rd');
    expect(ordinalSuffix(4)).toBe('th');
    expect(ordinalSuffix(11)).toBe('th');
    expect(ordinalSuffix(12)).toBe('th');
    expect(ordinalSuffix(13)).toBe('th');
    expect(ordinalSuffix(21)).toBe('st');
    expect(ordinalSuffix(25)).toBe('th');
  });

  it('formats cover dates cleanly', () => {
    expect(formatCoverDateParts({ month: 'January', day: 15, year: 2026 })).toEqual({
      prefix: 'January 15',
      sup: 'th',
      suffix: ', 2026',
    });
    expect(formatCoverDateParts('December 2026')).toEqual({
      prefix: 'December 2026',
    });
  });
});

describe('computeFlowGraph', () => {
  it('computes combined flow totals with zero imbalance', () => {
    const combined: FlowScenarioConfig = {
      titleLines: ['Flow Diagram', '2025'],
      incomes: [
        { label: 'Partner A Salary', amount: 100000 },
        { label: 'Partner B Salary', amount: 80000 },
        { label: 'Annual Bonus', amount: 5000 },
      ],
      outflows: [
        { label: 'Taxes', amount: 45000 },
        {
          label: 'Savings',
          children: [
            { label: '401k', amount: 25000 },
            { label: 'HSA', amount: 6000 },
            { label: 'Stock Plan', amount: 10000 },
            { label: 'Cash/Investments', autoRemainder: true },
          ],
        },
        { label: 'Housing', amount: 36000 },
        { label: 'Budget', children: SHARED_BUDGET },
        { label: 'Insurance', amount: 2500 },
        { label: 'Transportation', amount: 4500 },
      ],
    };

    const result = computeFlowGraph(combined);
    expect(result.totalIncome).toBe(185000);
    expect(result.totalOutflows).toBe(185000);
    expect(result.imbalance).toBe(0);

    const savingsNode = result.nodes.find((n) => n.label === 'Savings');
    const budgetNode = result.nodes.find((n) => n.label === 'Budget');
    const remainderNode = result.nodes.find((n) => n.label === 'Cash/Investments');
    expect(savingsNode?.value).toBe(67000);
    expect(budgetNode?.value).toBe(30000);
    expect(remainderNode?.value).toBe(26000);
  });

  it('computes single-income flow with autoRemainder', () => {
    const single: FlowScenarioConfig = {
      titleLines: ['Flow Diagram', '2025', '(Single Income)'],
      incomes: [
        { label: 'Partner A Salary', amount: 100000 },
        { label: 'Annual Bonus', amount: 5000 },
      ],
      outflows: [
        {
          label: 'Savings',
          children: [
            { label: '401k', amount: 8000 },
            { label: 'HSA', amount: 3000 },
            { label: 'Extra/Investments', autoRemainder: true },
          ],
        },
        { label: 'Taxes', amount: 20000 },
        { label: 'Budget', children: SHARED_BUDGET },
        { label: 'Housing', amount: 36000 },
        { label: 'Insurance', amount: 2500 },
        { label: 'Transportation', amount: 4500 },
      ],
    };

    const result = computeFlowGraph(single);
    expect(result.totalIncome).toBe(105000);
    expect(result.totalOutflows).toBe(105000);
    expect(result.imbalance).toBe(0);

    const savingsNode = result.nodes.find((n) => n.label === 'Savings');
    const extraNode = result.nodes.find((n) => n.label === 'Extra/Investments');
    expect(extraNode?.value).toBe(1000);
    expect(savingsNode?.value).toBe(12000);
  });
});

describe('computeNetWorthStats', () => {
  it('computes period delta, day count, and latest value accurately', () => {
    const stats = computeNetWorthStats([
      { date: '2025-07-01', value: 200000.25 },
      { date: '2025-10-01', value: 228000 },
      { date: '2025-12-30', value: 248500.25 },
      { date: '2025-12-31', value: 250000.25 },
    ]);

    expect(stats.dayCount).toBe(184);
    expect(stats.latestValue).toBeCloseTo(250000.25, 2);
    expect(stats.periodDelta).toBeCloseTo(50000, 2);
    expect(stats.lastStepDelta).toBeCloseTo(1500, 2);
    expect(stats.startDateLabel).toBe('7/1/2025');
    expect(stats.endDateLabel).toBe('12/31/2025');
  });
});

describe('computeNetWorthBreakdown', () => {
  it('auto-aggregates accounts by category and adds extraAmount', () => {
    const accounts: AccountItem[] = [
      { name: 'Checking', balance: 10000, category: 'cash', color: '#D6F5B8' },
      { name: 'Savings', balance: 8000, category: 'cash', color: '#B2E49D' },
      { name: 'Emergency Fund', balance: 12000, category: 'cash', color: '#88D69B' },
      { name: 'Roth IRA A', balance: 50000, category: 'investments', color: '#52C48D' },
      { name: 'Roth IRA B', balance: 40000, category: 'investments', color: '#78D0C4' },
      { name: '401k A', balance: 25000, category: 'investments', color: '#5CAFC8' },
      { name: '401k B', balance: 20000, category: 'investments', color: '#4493B5' },
      { name: 'Brokerage', balance: 30000, category: 'investments', color: '#E5CA73' },
      { name: 'HSA', balance: 10000, category: 'investments', color: '#DF9671' },
    ];
    const categories: NetWorthCategoryConfig[] = [
      { id: 'cash', label: 'Cash', color: '#C6ECAE' },
      { id: 'investments', label: 'Investments', color: '#52C48D' },
      { id: 'homeEquity', label: 'Home Equity', color: '#5CAFC8', extraAmount: 45000.25 },
    ];

    const breakdown = computeNetWorthBreakdown(accounts, categories);
    expect(breakdown.slices[0].value).toBe(30000);
    expect(breakdown.slices[1].value).toBe(175000);
    expect(breakdown.slices[2].value).toBeCloseTo(45000.25, 2);
    expect(breakdown.total).toBeCloseTo(250000.25, 2);
    const pctSum = breakdown.slices.reduce((acc, s) => acc + s.percentage, 0);
    expect(pctSum).toBeCloseTo(1, 5);
  });
});
