# Year-in-Review Financial Presentation

A reusable, config-driven **React + Vite + TypeScript** presentation framework for annual family financial reviews. Plug your numbers, highlights, goals, and photos into one typed config file — totals, Sankey flow percentages, net worth deltas, and asset-allocation shares calculate automatically.

![Example Template Cover Slide](docs/screenshots/cover.png)

## Why Use This?

Most annual financial reviews end up as a fragile deck of pasted screenshots from SankeyMATIC, bank dashboards, and spreadsheets — meaning every number tweak forces you to re-export and re-align everything from scratch.

This project replaces that workflow with **code**:

- **One config, auto-calculated math:** Update an income, budget category, or account balance in a typed TypeScript file and every total, percentage, delta, and chart updates automatically.
- **Built-in scenario modeling:** Define shared `BUDGET_ITEMS` once and reuse them across multiple Sankey flow slides (e.g., *Combined Income* vs. *Single Income*) with `autoRemainder: true` keeping every flow balanced to the dollar.
- **Cohesive, presentation-ready theme:** Every chart (Sankey, area, donut, bar) shares the same evergreen, mint, lake-blue, and botanical palette instead of looking like mismatched app screenshots.
- **Smooth presenting & 1:1 PDF export:** Uniformly scaled `1280×720` (16:9) canvas, keyboard/touch navigation, URL deep-links (`#<deckId>/<slideNumber>`), live slide overview grid, fullscreen, and one-key `P` print-to-PDF export.
- **Privacy by default:** `src/data/personal/*` and `public/assets/personal/*` are gitignored so real financial numbers and family photos never get committed. Cloning the repo without personal files loads the anonymized **Example Template** shown here automatically.

## Showcase (Example Template)

All screenshots below come from the built-in anonymized **Example Template** (`src/data/example.ts` + custom SVG artwork in `public/assets/example/`).

### Interactive Sankey Flow Diagram
Supports 1, 2, or more scenarios per year with hover highlights, share-of-income tooltips, and automatic column label spacing.

![Sankey Flow Diagram](docs/screenshots/flow-diagram.png)

### Net Worth History
Area chart with gradient fill, period deltas, 1-day change, date range badge, and interactive hover crosshair.

![Net Worth History](docs/screenshots/net-worth.png)

### Net Worth & Account Breakdown
Donut slices automatically aggregate accounts by `category` plus optional manual equity (like `Home Equity`).

| Net Worth Breakdown | Account Breakdown |
| :---: | :---: |
| ![Net Worth Breakdown Donut](docs/screenshots/net-worth-breakdown.png) | ![Account Breakdown Bar Chart](docs/screenshots/account-breakdown.png) |

### Live Slide Overview Grid
Press `G` anytime to jump between slides in a responsive grid of live previews.

![Slide Overview Grid](docs/screenshots/overview-grid.png)

## How It Works

### 1. Plug In Your Numbers (`src/data/personal/2026.ts`)

Every deck is a single typed `FinancialReviewConfig` object. Reuse shared budget constants across scenarios and mark one savings leaf with `autoRemainder: true` so your Sankey diagrams always balance:

```ts
const SHARED_BUDGET_ITEMS: FlowItem[] = [
  { label: 'Shopping & Home', amount: 11200, color: '#E5CA73' },
  { label: 'Travel & Getaways', amount: 6400, color: '#6EC4D1' },
  { label: 'Groceries', amount: 6200, color: '#8BC98D' },
  { label: 'Dining Out', amount: 3600, color: '#B5CC6F' },
];

flowDiagrams: [
  {
    id: 'flow-2026-combined',
    titleLines: ['Flow Diagram', '2026'],
    incomes: [
      { label: 'Partner A Salary', amount: 112000, color: '#6EB5C0' },
      { label: 'Partner B Salary', amount: 88000, color: '#8AC7B4' },
    ],
    outflows: [
      { label: 'Taxes', amount: 52000, color: '#7096AD' },
      {
        label: 'Savings',
        color: '#52C48D',
        children: [
          { label: '401k', amount: 31000, color: '#78D6B8' },
          // Automatically fills remaining unallocated income
          { label: 'Cash & Brokerage', autoRemainder: true, color: '#B8E8A5' },
        ],
      },
      { label: 'Housing', amount: 36000, color: '#4FA3C7' },
      { label: 'Budget', color: '#E5CA73', children: SHARED_BUDGET_ITEMS },
    ],
  },
];
```

And your donut chart rolls up automatically from your account list:

```ts
netWorthBreakdown: {
  title: 'Net Worth Breakdown',
  photo: { src: '/assets/personal/2026/portrait.jpg', alt: 'Family portrait' },
  categories: [
    { id: 'cash', label: 'Cash', color: '#C6ECAE' },
    { id: 'investments', label: 'Investments', color: '#52C48D' },
    { id: 'homeEquity', label: 'Home Equity', color: '#5CAFC8', extraAmount: 78200 },
  ],
},
```

You can also choose a built-in theme preset (`themePreset: 'evergreen' | 'ink-wash'`) or override individual color tokens via `theme?: Partial<ThemePalette>` in your config file.

### 2. Included Slide Templates (12-Slide Default Arc)

| # | Slide | Template |
| --- | --- | --- |
| 1 | **Cover** | Full-bleed hero backdrop with title and ordinal date footer |
| 2 | **Year-in-Review** | Highlight bullets (nested sub-bullets supported) + 2 stacked photos |
| 3 | **Tailwinds** | Bullets + right white-cutout framed photo |
| 4–5 | **Flow Diagrams** | Dynamic `SankeyChart` — add 1, 2, or more scenarios in `flowDiagrams` |
| 6 | **Net Worth** | Area chart with gradient fill, stats header, and hover crosshair |
| 7 | **Net Worth Breakdown** | Tall portrait photo + interactive category donut chart |
| 8 | **Account Breakdown** | Rounded botanical bar chart + multi-row legend |
| 9 | **Goals** | Stacked title + icon/photo rows for next year's goals |
| 10 | **Headwinds** | Bullets + diagonal overlapping 2-photo collage |
| 11 | **Closing** | Full-bleed hero backdrop with thank-you message & family footer |
| 12 | **Dinner Activity** | Spacious discussion prompts + 2 stacked photos |

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL shown in your terminal to browse the **Example Template**.

## Creating a New Year

1. Copy the example template into the gitignored `personal/` folder:
   ```bash
   cp src/data/example.ts src/data/personal/2026.ts
   ```
2. Drop your photos into `public/assets/personal/2026/` and update the image paths in `src/data/personal/2026.ts`.
3. Replace the sample numbers, bullets, goals, and net worth history points.
4. Refresh the browser — `src/data/registry.ts` automatically discovers every file in `src/data/personal/*.ts`, sorts newest year first, and adds them to the bottom deck selector.

> **Tip:** Both `src/data/personal/*` and `public/assets/personal/*` (plus `*.pdf` and `.env*`) are gitignored, so you can push framework changes publicly while keeping your personal data and photos private (e.g., backed up in iCloud/Dropbox or a separate private repo).

## Exporting to PDF

1. Press `P` (or click the printer icon in the bottom control bar).
2. In your browser's print dialog, choose **Save as PDF**.
3. Enable **Background graphics** and set margins to **None** for crisp, edge-to-edge `1280×720` slides.

## Visual Editor & Photo Studio

Press **`E`** (or click the **pencil icon** in the bottom control bar) to open the live split-screen **Presentation Studio** right beside the active slide:

- **Slide tab:** Automatically matches whichever slide you're viewing — edit titles, dates, bullets (including nested sub-bullets), Sankey flow incomes/outflows (with live balance checking and 1-click `autoRemainder`), goals, and accounts.
- **CSV Net Worth Import:** Paste `Date, Value` rows straight from Empower, Fidelity, or Excel to populate the Net Worth area chart instantly.
- **Photos tab:** Bulk drag-and-drop multiple photos into `public/assets/personal/<year>/`, auto-resize them to crisp presentation dimensions, pick photos from your uploaded library or theme backdrops, and drag the **focal-point reticle** to crop portraits perfectly in real time.
- **Setup tab:** Switch between **Evergreen** (dark) and **Ink Wash** (light sumi-e) theme presets, edit the deck label/year, or click **`+`** to spin up a new year.
- **Save behavior:** When running locally via `npm run dev`, a dev-only Vite middleware saves directly to `src/data/personal/<year>.ts` and uploads images to `public/assets/personal/<year>/`. In static builds, it automatically downloads a clean `.ts` file instead.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `E` | Toggle Presentation Studio / Editor |
| `→` / `Space` / `PageDown` | Next slide |
| `←` / `PageUp` | Previous slide |
| `Home` / `End` | First / last slide |
| `G` | Toggle slide overview grid |
| `F` | Toggle fullscreen |
| `P` | Export PDF / Print |
| `Esc` | Close overview grid |

## Scripts

- `npm run dev` — Start local dev server
- `npm run typecheck` — Run TypeScript type checks
- `npm test` — Run calculation unit tests (Vitest)
- `npm run build` — Typecheck and build production bundle to `dist/`
