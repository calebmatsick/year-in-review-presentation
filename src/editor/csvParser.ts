import type { NetWorthPoint } from '../data/schema';

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function toIsoDate(raw: string): string | null {
  const s = raw.trim().replace(/^["']|["']$/g, '');
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // M/D/YYYY or M-D-YYYY
  const us = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (us) {
    const m = Number(us[1]);
    const d = Number(us[2]);
    const y = Number(us[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // "Jan 5, 2026" or "January 5 2026"
  const named = /^([a-zA-Z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(s);
  if (named) {
    const m = MONTH_MAP[named[1].slice(0, 3).toLowerCase()];
    const d = Number(named[2]);
    const y = Number(named[3]);
    if (m && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return null;
}

function parseNumericValue(raw: string): number | null {
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').replace(/[$,\s]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function splitRow(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t');
  }
  // Respect quoted CSV cells like "2026-01-01","$250,000.00"
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/**
 * Parses pasted CSV or TSV text into sorted, deduplicated NetWorthPoint rows.
 * Automatically ignores header lines and handles `$` / `,` currency formatting.
 */
export function parseNetWorthCsv(input: string): { points: NetWorthPoint[]; skipped: number } {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const byDate = new Map<string, number>();
  let skipped = 0;

  for (const line of lines) {
    const cols = splitRow(line);
    if (cols.length < 2) {
      skipped += 1;
      continue;
    }
    const iso = toIsoDate(cols[0]);
    // Support unquoted currency values containing thousands commas (e.g. `2026-01-01,$455,000.00`)
    const valueRaw = cols.length === 2 ? cols[1] : cols.slice(1).join(',');
    const val = parseNumericValue(valueRaw);
    if (!iso || val === null) {
      skipped += 1;
      continue;
    }
    byDate.set(iso, val);
  }

  const points = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }));

  return { points, skipped };
}
