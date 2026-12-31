# Year-in-Review Financial Presentation

A reusable, config-driven **React + Vite + TypeScript** presentation framework for annual family financial reviews — complete with two built-in themes (**Evergreen** & **Ink Wash**) and a live split-screen **Presentation Studio & Photo Studio** GUI. Plug in your numbers, highlights, goals, and photos via the visual editor or a typed config file — totals, Sankey flow percentages, net worth deltas, and asset-allocation shares calculate automatically.

![Example Template Cover Slide](docs/screenshots/cover.png)

## Why Use This?

Most annual financial reviews end up as a fragile deck of pasted screenshots from SankeyMATIC, bank dashboards, and spreadsheets — meaning every number tweak forces you to re-export and re-align everything from scratch.

This project replaces that workflow with **code (plus a built-in GUI when you want one)**:

- **Visual Studio or typed config — your choice:** Edit every slide live in the split-screen **Presentation Studio** (`E`) or edit a clean TypeScript config file directly.
- **One config, auto-calculated math:** Update an income, budget category, or account balance and every total, percentage, delta, and chart updates automatically.
- **Built-in scenario modeling:** Define shared `BUDGET_ITEMS` once and reuse them across multiple Sankey flow slides (e.g., *Combined Income* vs. *Single Income*) with `autoRemainder: true` keeping every flow balanced to the dollar.
- **Two cohesive theme presets:** Pick **Evergreen** (dark forest + pale mint) or **Ink Wash** (light sumi-e watercolor + serif typography) per year — every chart, card, and tooltip adapts automatically instead of looking like mismatched app screenshots.
- **Smooth presenting & 1:1 PDF export:** Uniformly scaled `1280×720` (16:9) canvas, keyboard/touch navigation, URL deep-links (`#<deckId>/<slideNumber>`), live slide overview grid, fullscreen, and one-key `P` print-to-PDF export.
- **Privacy by default:** `src/data/personal/*` and `public/assets/personal/*` (plus `*.pdf` and `.env*`) are gitignored so real financial numbers and family photos never get committed. Cloning the repo without personal files loads the anonymized **Example Template** shown here automatically.

## Built-in Theme Presets

Switch themes per year with `themePreset: 'evergreen' | 'ink-wash'` in your config, toggle live inside the Studio **Setup** tab, or preview directly via `?theme=ink-wash`.

| Evergreen (Dark Forest) | Ink Wash (Light Sumi-e) |
| :---: | :---: |
| ![Evergreen Theme Cover](docs/screenshots/cover.png) | ![Ink Wash Theme Cover](docs/screenshots/ink-wash-cover.png) |

## Visual Editor & Photo Studio

Press **`E`** (or click the **pencil icon** in the bottom control bar) to open the live split-screen **Presentation Studio** right beside the active slide.

| Live Sankey Flow Editor | Photo Studio & Focal-Point Cropper (Ink Wash) |
| :---: | :---: |
| ![Presentation Studio Editing Sankey](docs/screenshots/studio-editor.png) | ![Presentation Studio Photo Focal Picker](docs/screenshots/studio-photos.png) |

- **Slide tab:** Automatically follows whichever slide you're viewing — edit titles, dates, bullets (including nested sub-bullets), Sankey flow incomes/outflows (with live `Balanced ✓` check and 1-click `Auto-balance`), goals, and accounts.
- **CSV / TSV Net Worth Import:** Paste `Date, Value` rows straight from Empower, Fidelity, or Excel (supports quoted and unquoted `$` currency commas) to update the Net Worth area chart instantly.
- **Photos tab:** Drag-and-drop single uploads or **Bulk Upload Photos** into `public/assets/personal/<year>/`, auto-resize them in the browser to crisp presentation dimensions, pick from your uploaded library or built-in theme backdrops, and drag the **focal-point reticle** (`objectPosition`) to frame portraits perfectly in real time.
- **Setup tab & `+` New Year:** Switch between **Evergreen** and **Ink Wash** theme presets, update the deck label/year, or duplicate into a new year in one click.
- **Local save vs. static export:** When running locally with `npm run dev`, a dev-only Vite middleware saves directly to `src/data/personal/<year>.ts` and uploads images to `public/assets/personal/<year>/` (never bundled into production `dist/`). In static builds, it automatically downloads a clean `.ts` file instead.

## Showcase (Example Template)

All screenshots below come from the built-in anonymized **Example Template** (`src/data/example.ts` + custom SVG artwork in `public/assets/example/` and reusable sumi-e artwork in `public/assets/themes/ink-wash/`).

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

You can choose a built-in preset (`themePreset: 'evergreen' | 'ink-wash'`) or override individual color tokens via `theme?: Partial<ThemePalette>`.

### Included Slide Templates (12-Slide Default Arc)

| # | Slide | Template |
| --- | --- | --- |
| 1 | **Cover** | Full-bleed hero backdrop with title and ordinal date |
| 2 | **Year-in-Review** | Highlight bullets (nested sub-bullets supported) + 2 stacked photos |
| 3 | **Tailwinds** | Bullets + right cutout-framed photo |
| 4–5 | **Flow Diagrams** | Dynamic `SankeyChart` — add 1, 2, or more scenarios in `flowDiagrams` |
| 6 | **Net Worth** | Area chart with gradient fill, stats header, and hover crosshair |
| 7 | **Net Worth Breakdown** | Tall portrait photo + interactive category donut chart |
| 8 | **Account Breakdown** | Rounded bar chart + multi-row legend |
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

### Option A — Using the GUI (Fastest)

1. Press **`E`** (or click the **pencil icon**) to open **Presentation Studio**.
2. Click **`+`** in the top action bar to create a new year copy (pick year, family label, and **Evergreen** or **Ink Wash** theme).
3. Fill in numbers, paste your Net Worth CSV, drag-and-drop photos, and tweak focal points live.
4. Click **Save** — writes straight to `src/data/personal/<year>.ts` (gitignored).

### Option B — Copy Config File Manually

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
| `Esc` | Close overview grid or Presentation Studio |

## Scripts

- `npm run dev` — Start local dev server (with live editor persistence)
- `npm run typecheck` — Run TypeScript type checks
- `npm test` — Run unit tests (Vitest)
- `npm run build` — Typecheck and build production bundle to `dist/`
