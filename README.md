# Year-in-Review Financial Presentation

A reusable, config-driven **React + Vite + TypeScript** presentation framework for annual family financial reviews. Plug in your numbers, highlights, goals, and photos via a single typed config file — totals, Sankey flow percentages, net worth deltas, and asset-allocation shares calculate automatically.

## Features

- **16:9 Scaled Slide Engine** (`1280×720` canvas) with keyboard shortcuts, touch swipes, URL deep-linking (`#<deckId>/<slideNumber>`), fullscreen, and a live slide **Overview Grid**.
- **Interactive SVG Charts**:
  - **Sankey Flow Diagram** (`d3-sankey`) with hover highlights, share-of-income tooltips, and `autoRemainder` balancing. Supports 1, 2, or more scenarios per year (e.g. Combined + Single Income).
  - **Net Worth History Area Chart** with date-range stats, hover crosshair, and exact daily readout.
  - **Net Worth Breakdown Donut** that auto-sums accounts by category plus optional manual equity (e.g. Home Equity).
  - **Account Breakdown Bar Chart** with color-coded bars and multi-row legend.
- **Multi-Year Switcher**: Drop multiple yearly configs into `src/data/personal/` and switch between them from the floating bottom bar.
- **Privacy by Default**: `src/data/personal/*` and `public/assets/personal/*` are gitignored so personal financial numbers and family photos never get committed. Cloning without personal files automatically loads the anonymized **Example Template**.
- **1:1 PDF Export**: Press `P` (or click the print button) and choose **Save as PDF** with background graphics enabled for crisp `1280×720` slides.

## Quick Start

```bash
npm install
npm run dev
```

## Creating a New Year

1. Copy the example template into the gitignored `personal/` folder:
   ```bash
   cp src/data/example.ts src/data/personal/2026.ts
   ```
2. Add your photos under `public/assets/personal/2026/` and update the image paths in `src/data/personal/2026.ts`.
3. Update your income, budget, accounts, net worth history, bullets, and goals. Use `autoRemainder: true` on one savings leaf item so each Sankey diagram balances automatically.
4. Refresh the app — your new year appears automatically in the deck selector and defaults to the newest year.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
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
