import { describe, expect, it } from 'vitest';
import exampleDeck from '../data/example';
import { parseNetWorthCsv } from './csvParser';
import { serializeDeckToTs, stripCacheBuster } from './serializeDeck';

describe('stripCacheBuster & serializeDeckToTs', () => {
  it('removes ?v= timestamps from local asset paths', () => {
    expect(stripCacheBuster('/assets/personal/2026/review-1.jpg?v=1735589000')).toBe(
      '/assets/personal/2026/review-1.jpg'
    );
    expect(stripCacheBuster('data:image/jpeg;base64,abc123')).toBe(
      'data:image/jpeg;base64,abc123'
    );
  });

  it('produces valid TypeScript config output without isExample flag', () => {
    const output = serializeDeckToTs({
      ...exampleDeck,
      id: '2026-test',
      isExample: true,
      yearInReview: {
        ...exampleDeck.yearInReview,
        photos: [
          { src: '/assets/personal/2026-test/review-1.jpg?v=9999', alt: 'Photo 1' },
          { src: '/assets/personal/2026-test/review-2.jpg', alt: 'Photo 2' },
        ],
      },
    });

    expect(output).toContain("import type { FinancialReviewConfig } from '../schema';");
    expect(output).toContain('export default config;');
    expect(output).not.toContain('isExample');
    expect(output).not.toContain('?v=9999');
    expect(output).toContain('/assets/personal/2026-test/review-1.jpg');
  });
});

describe('parseNetWorthCsv', () => {
  it('parses headers, currency formatting, quoted values, and mixed date formats', () => {
    const raw = `
      Date,Net Worth
      "12/31/2026","$520,400.50"
      2026-01-01,$450,000
      Mar 15, 2026\t475120.25
      2026-01-01,$455,000.00
      bad row
    `;
    const { points, skipped } = parseNetWorthCsv(raw);
    expect(skipped).toBe(2); // header + "bad row"
    expect(points).toEqual([
      { date: '2026-01-01', value: 455000 },
      { date: '2026-03-15', value: 475120.25 },
      { date: '2026-12-31', value: 520400.5 },
    ]);
  });
});
