import type { FinancialReviewConfig, FlowItem } from './schema';

/**
 * Public Example Template
 * -----------------------
 * Copy this file to `src/data/personal/2026.ts` (which is gitignored) and plug in
 * your own numbers, goals, bullets, and photo paths under `public/assets/personal/2026/`.
 *
 * Totals, Sankey percentages, net worth deltas, and donut shares are all calculated
 * automatically from the numbers you enter here.
 */

// Define shared budget items once so multiple flow scenarios stay in sync.
const SHARED_BUDGET_ITEMS: FlowItem[] = [
  { label: 'Shopping & Home', amount: 11200, color: '#E5CA73' },
  { label: 'Travel & Getaways', amount: 6400, color: '#6EC4D1' },
  { label: 'Groceries', amount: 6200, color: '#8BC98D' },
  { label: 'Dining Out', amount: 3600, color: '#B5CC6F' },
  { label: 'Charity & Giving', amount: 2400, color: '#D9827B' },
  { label: 'Fitness & Hobbies', amount: 1800, color: '#A79FD6' },
  { label: 'Subscriptions & Phone', amount: 2400, color: '#8DA6B8' },
];

const FIXED_EXPENSES = {
  housing: 36000,
  insurance: 2800,
  transportation: 4200,
};

const exampleDeck: FinancialReviewConfig = {
  id: 'example',
  year: 2025,
  label: 'Example Template',
  isExample: true,

  cover: {
    titleLines: ['The Evergreen Family', 'Finances'],
    date: { month: 'January', day: 15, year: 2026 },
    heroImage: '/assets/example/forest-hero.svg',
  },

  yearInReview: {
    title: '2025 Year-in-Review',
    bullets: [
      {
        text: 'Big milestones:',
        children: ['Celebrated our anniversary', 'Settled into our home', 'Hit our savings goal'],
      },
      'Hosted family dinner nights',
      'Explored three national parks',
      'Started a new weekly hobby',
      'Built a stronger community',
      'and much more!',
    ],
    photos: [
      { src: '/assets/example/review-1.svg', alt: 'Mountain hiking illustration' },
      { src: '/assets/example/review-2.svg', alt: 'Cozy cabin illustration' },
    ],
  },

  tailwinds: {
    title: 'Tailwinds',
    bullets: [
      'Lower recurring subscription costs',
      'Emergency fund fully topped off',
      'Fixed-rate mortgage payment',
      'Potential refinance opportunity',
      'Home projects mostly complete',
      'Expected annual performance bonus',
    ],
    photo: { src: '/assets/example/tailwinds.svg', alt: 'Sunny trail illustration' },
  },

  // Add 1, 2, or more flow scenarios — each entry automatically generates its own slide.
  flowDiagrams: [
    {
      id: 'example-flow-combined',
      titleLines: ['Flow Diagram', '2025'],
      totalNodeLabel: 'Total Income',
      totalNodeColor: '#C6F0AE',
      incomes: [
        { label: 'Partner A Salary', amount: 112000, color: '#6EB5C0' },
        { label: 'Partner B Salary', amount: 88000, color: '#8AC7B4' },
        { label: 'Annual Bonus', amount: 8000, color: '#A8DF9A' },
      ],
      outflows: [
        { label: 'Taxes', amount: 52000, color: '#7096AD' },
        {
          label: 'Savings',
          color: '#52C48D',
          children: [
            { label: '401k', amount: 31000, color: '#78D6B8' },
            { label: 'HSA', amount: 7200, color: '#9BD3D4' },
            // Set `autoRemainder: true` on ONE leaf to keep the diagram perfectly balanced!
            { label: 'Cash & Brokerage', autoRemainder: true, color: '#B8E8A5' },
          ],
        },
        { label: 'Housing', amount: FIXED_EXPENSES.housing, color: '#4FA3C7' },
        { label: 'Budget', color: '#E5CA73', children: SHARED_BUDGET_ITEMS },
        { label: 'Insurance', amount: FIXED_EXPENSES.insurance, color: '#8CA6C9' },
        { label: 'Transportation', amount: FIXED_EXPENSES.transportation, color: '#DF9671' },
      ],
    },
    {
      id: 'example-flow-single',
      titleLines: ['Flow Diagram', '2025', '(Single Income)'],
      totalNodeLabel: 'Total Income',
      totalNodeColor: '#C6F0AE',
      incomes: [
        { label: 'Partner A Salary', amount: 112000, color: '#6EB5C0' },
        { label: 'Annual Bonus', amount: 8000, color: '#A8DF9A' },
      ],
      outflows: [
        {
          label: 'Savings',
          color: '#52C48D',
          children: [
            { label: '401k', amount: 11200, color: '#78D6B8' },
            { label: 'HSA', amount: 3600, color: '#9BD3D4' },
            { label: 'Extra Savings', autoRemainder: true, color: '#B8E8A5' },
          ],
        },
        { label: 'Taxes', amount: 26400, color: '#7096AD' },
        {
          label: 'Budget',
          color: '#E5CA73',
          children: SHARED_BUDGET_ITEMS.map((item) => ({ ...item })),
        },
        { label: 'Housing', amount: FIXED_EXPENSES.housing, color: '#4FA3C7' },
        { label: 'Insurance', amount: FIXED_EXPENSES.insurance, color: '#8CA6C9' },
        { label: 'Transportation', amount: FIXED_EXPENSES.transportation, color: '#DF9671' },
      ],
    },
  ],

  netWorth: {
    title: 'Net Worth',
    accountLabel: 'ALL ACCOUNTS',
    history: [
      { date: '2025-07-01', value: 248000 },
      { date: '2025-07-15', value: 254500 },
      { date: '2025-08-01', value: 261200 },
      { date: '2025-08-15', value: 259400 },
      { date: '2025-09-01', value: 268900 },
      { date: '2025-09-15', value: 274100 },
      { date: '2025-10-01', value: 281600 },
      { date: '2025-10-15', value: 278400 },
      { date: '2025-11-01', value: 289500 },
      { date: '2025-11-15', value: 295200 },
      { date: '2025-12-01', value: 304800 },
      { date: '2025-12-15', value: 311200 },
      { date: '2025-12-30', value: 316450 },
      { date: '2025-12-31', value: 318200 },
    ],
  },

  // Donut slice values auto-sum matching accounts by `category`, plus optional `extraAmount`.
  netWorthBreakdown: {
    title: 'Net Worth Breakdown',
    photo: { src: '/assets/example/portrait.svg', alt: 'Evening forest lake illustration' },
    categories: [
      { id: 'cash', label: 'Cash', color: '#C6ECAE' },
      { id: 'investments', label: 'Investments', color: '#52C48D' },
      { id: 'homeEquity', label: 'Home Equity', color: '#5CAFC8', extraAmount: 78200 },
    ],
  },

  accountBreakdown: {
    title: 'Account Breakdown',
    accounts: [
      { name: 'Checking', balance: 9500, category: 'cash', color: '#D6F5B8' },
      { name: 'High-Yield Savings', balance: 14500, category: 'cash', color: '#B2E49D' },
      { name: 'Emergency Fund', balance: 12000, category: 'cash', color: '#88D69B' },
      { name: 'Roth IRA A', balance: 58000, category: 'investments', color: '#52C48D' },
      { name: 'Roth IRA B', balance: 44000, category: 'investments', color: '#78D0C4' },
      { name: '401k A', balance: 32000, category: 'investments', color: '#5CAFC8' },
      { name: '401k B', balance: 24000, category: 'investments', color: '#4493B5' },
      { name: 'Brokerage', balance: 31000, category: 'investments', color: '#E5CA73' },
      { name: 'HSA', balance: 15000, category: 'investments', color: '#DF9671' },
    ],
  },

  goals: {
    titleLines: ['Goals for', '2026'],
    items: [
      {
        title: 'Dining',
        description: 'Cook more weeknight meals and savor special nights out.',
        photo: { src: '/assets/example/goal-dining.svg', alt: 'Dining table illustration' },
      },
      {
        title: 'Movies',
        description: 'Schedule a cozy movie night every week — popcorn included.',
        photo: { src: '/assets/example/goal-movies.svg', alt: 'Movie night illustration' },
      },
      {
        title: 'Reading',
        description: 'Keep up the daily reading habit and share favorites together.',
        photo: { src: '/assets/example/goal-reading.svg', alt: 'Open book illustration' },
      },
    ],
  },

  headwinds: {
    title: 'Headwinds',
    bullets: [
      'Unexpected home or car repairs',
      'Lifestyle inflation',
      'Market volatility',
      'Upcoming life transitions',
    ],
    photos: [
      { src: '/assets/example/headwinds-1.svg', alt: 'City skyline illustration' },
      { src: '/assets/example/headwinds-2.svg', alt: 'Winding autumn road illustration' },
    ],
  },

  closing: {
    messageLines: ['Thank you so much,', 'here’s to next year!'],
    footer: 'The Evergreens est. 2020',
    heroImage: '/assets/example/forest-hero.svg',
  },

  dinnerActivity: {
    title: 'Dinner Activity',
    bullets: ['What next!', 'Future plans', 'Dreams'],
    photos: [
      { src: '/assets/example/dinner-1.svg', alt: 'Waterfall overlook illustration' },
      { src: '/assets/example/dinner-2.svg', alt: 'Starry campfire illustration' },
    ],
  },
};

export default exampleDeck;
