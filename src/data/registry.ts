import exampleDeck from './example';
import type { FinancialReviewConfig } from './schema';

/**
 * Automatically discovers any personal yearly configs placed in `src/data/personal/*.ts`
 * (which is gitignored so sensitive financial data and photos are never committed).
 *
 * When cloned publicly without personal files, the app gracefully defaults to `exampleDeck`.
 */
const personalModules = import.meta.glob<{ default: FinancialReviewConfig }>(
  './personal/*.ts',
  { eager: true }
);

export function getDecks(): FinancialReviewConfig[] {
  const personalDecks = Object.values(personalModules)
    .map((mod) => mod.default)
    .filter((deck): deck is FinancialReviewConfig => Boolean(deck && deck.id))
    .sort((a, b) => b.year - a.year || a.label.localeCompare(b.label));

  return [...personalDecks, exampleDeck];
}
