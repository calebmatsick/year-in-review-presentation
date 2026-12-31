import { useState } from 'react';
import { FileSpreadsheet, Plus, Trash2 } from 'lucide-react';
import { computeNetWorthStats, formatCurrency } from '../data/calculations';
import type { FinancialReviewConfig } from '../data/schema';
import { parseNetWorthCsv } from './csvParser';
import { PhotoStudioField } from './PhotoStudioField';

interface NetWorthEditorProps {
  deck: FinancialReviewConfig;
  localSaveEnabled: boolean;
  onChange: (next: FinancialReviewConfig['netWorth']) => void;
  onToast: (msg: string) => void;
}

export function NetWorthEditor({
  deck,
  localSaveEnabled,
  onChange,
  onToast,
}: NetWorthEditorProps) {
  const [csvText, setCsvText] = useState('');
  const nw = deck.netWorth;
  const stats = computeNetWorthStats(nw.history);

  const handleImportCsv = () => {
    const { points, skipped } = parseNetWorthCsv(csvText);
    if (points.length === 0) {
      onToast('No valid date,value rows found. Example: 2026-01-01, 250000');
      return;
    }
    onChange({ ...nw, history: points });
    setCsvText('');
    onToast(`Imported ${points.length} data points${skipped > 0 ? ` (${skipped} skipped)` : ''}`);
  };

  return (
    <div className="ed-stack">
      <div className="ed-balance-bar is-ok">
        <span>{stats.dayCount} days</span>
        <span>{formatCurrency(stats.periodDelta, { showSign: true })}</span>
        <strong>{formatCurrency(stats.latestValue, { decimals: 2 })}</strong>
      </div>

      <div className="ed-section">
        <label className="ed-label">Slide Title</label>
        <input
          type="text"
          className="ed-input"
          value={nw.title}
          onChange={(e) => onChange({ ...nw, title: e.target.value })}
        />
        <label className="ed-label" style={{ marginTop: 8 }}>Account Label</label>
        <input
          type="text"
          className="ed-input"
          value={nw.accountLabel ?? 'ALL ACCOUNTS'}
          onChange={(e) => onChange({ ...nw, accountLabel: e.target.value })}
        />
      </div>

      {/* CSV / Spreadsheet Importer */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">
            <FileSpreadsheet size={13} /> Paste CSV / Spreadsheet Data
          </span>
        </div>
        <textarea
          className="ed-textarea"
          rows={4}
          placeholder={`Date, Value\n2026-01-01, $250,000.00\n2026-06-01, $285,000\n2026-12-31, $320,000`}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
        />
        <button
          type="button"
          className="ed-btn ed-btn--secondary"
          style={{ marginTop: 6, width: '100%' }}
          onClick={handleImportCsv}
          disabled={!csvText.trim()}
        >
          Import & Replace History
        </button>
      </div>

      {/* Manual Points List */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">Data Points ({nw.history.length})</span>
          <button
            type="button"
            className="ed-text-btn"
            onClick={() => {
              const last = nw.history[nw.history.length - 1];
              onChange({
                ...nw,
                history: [
                  ...nw.history,
                  { date: `${deck.year}-12-31`, value: last ? last.value : 0 },
                ],
              });
            }}
          >
            <Plus size={13} /> Add Point
          </button>
        </div>
        <div className="ed-points-scroll">
          {nw.history.map((pt, idx) => (
            <div key={idx} className="ed-row">
              <input
                type="text"
                className="ed-input ed-input--sm"
                value={pt.date}
                onChange={(e) => {
                  const next = [...nw.history];
                  next[idx] = { ...pt, date: e.target.value };
                  onChange({ ...nw, history: next });
                }}
              />
              <input
                type="number"
                className="ed-input ed-input--sm ed-input--num"
                value={pt.value}
                onChange={(e) => {
                  const next = [...nw.history];
                  next[idx] = { ...pt, value: Number(e.target.value) || 0 };
                  onChange({ ...nw, history: next });
                }}
              />
              <button
                type="button"
                className="ed-icon-btn ed-icon-btn--danger"
                onClick={() =>
                  onChange({
                    ...nw,
                    history: nw.history.filter((_, i) => i !== idx),
                  })
                }
                title="Delete point"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Optional static screenshot override */}
      <div className="ed-section">
        <span className="ed-label">Optional Chart Screenshot Override</span>
        <div className="ed-hint" style={{ marginBottom: 6 }}>
          Leave blank to use the live interactive area chart above.
        </div>
        <PhotoStudioField
          label="Net Worth Screenshot"
          slotKey="networth-chart"
          deckId={deck.id}
          photo={{ src: nw.screenshotSrc ?? '', alt: 'Net worth chart screenshot' }}
          isExampleDeck={Boolean(deck.isExample)}
          localSaveEnabled={localSaveEnabled}
          onChange={(p) => onChange({ ...nw, screenshotSrc: p.src || undefined })}
          onToast={onToast}
        />
      </div>
    </div>
  );
}
