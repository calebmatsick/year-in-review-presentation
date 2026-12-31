import type { FinancialReviewConfig } from '../data/schema';

/** Strips runtime cache-busting `?v=...` query params from local asset URLs. */
export function stripCacheBuster(src: string): string {
  if (!src || src.startsWith('data:')) return src;
  return src.replace(/\?v=\d+$/, '');
}

function cleanValue(value: unknown, key?: string): unknown {
  if (key === 'isExample') return undefined;
  if (typeof value === 'string' && (key === 'src' || key === 'heroImage' || key === 'screenshotSrc')) {
    return stripCacheBuster(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => cleanValue(item));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      const cleaned = cleanValue(v, k);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return out;
  }
  return value;
}

const IDENT_RE = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;

function formatTs(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  const nextPad = '  '.repeat(indent + 1);

  if (value === null) return 'null';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'string') return JSON.stringify(value);

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    // Keep compact single-line format for simple numeric/date point objects or short string arrays
    const allShortStrings = value.every((v) => typeof v === 'string' && v.length < 36);
    if (allShortStrings && value.length <= 3) {
      return `[${value.map((v) => JSON.stringify(v)).join(', ')}]`;
    }
    const items = value.map((item) => `${nextPad}${formatTs(item, indent + 1)}`);
    return `[\n${items.join(',\n')},\n${pad}]`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return '{}';
    const isFlatShort =
      entries.length <= 4 &&
      entries.every(([, v]) => v === null || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length < 36));
    if (isFlatShort) {
      const inner = entries
        .map(([k, v]) => `${IDENT_RE.test(k) ? k : JSON.stringify(k)}: ${formatTs(v, indent + 1)}`)
        .join(', ');
      return `{ ${inner} }`;
    }
    const lines = entries.map(([k, v]) => {
      const formattedKey = IDENT_RE.test(k) ? k : JSON.stringify(k);
      return `${nextPad}${formattedKey}: ${formatTs(v, indent + 1)}`;
    });
    return `{\n${lines.join(',\n')},\n${pad}}`;
  }

  return String(value);
}

/**
 * Serializes a FinancialReviewConfig into clean, formatted TypeScript
 * ready to save into `src/data/personal/<id>.ts`.
 */
export function serializeDeckToTs(config: FinancialReviewConfig): string {
  const sanitized = cleanValue(config) as Record<string, unknown>;
  const body = formatTs(sanitized, 0);
  return `import type { FinancialReviewConfig } from '../schema';\n\nconst config: FinancialReviewConfig = ${body};\n\nexport default config;\n`;
}
