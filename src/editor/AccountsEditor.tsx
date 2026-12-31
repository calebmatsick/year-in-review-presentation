import { Plus, Trash2 } from 'lucide-react';
import { computeNetWorthBreakdown, formatCurrency } from '../data/calculations';
import type { FinancialReviewConfig } from '../data/schema';

const BAR_COLORS = ['#B3C9BE', '#9BB8AA', '#4F8478', '#6B86A0', '#53738E', '#C9A46B', '#C89274', '#D9786A'];

interface AccountsEditorProps {
  deck: FinancialReviewConfig;
  mode: 'accounts' | 'breakdown';
  onChangeAccounts: (next: FinancialReviewConfig['accountBreakdown']) => void;
  onChangeBreakdown: (next: FinancialReviewConfig['netWorthBreakdown']) => void;
}

export function AccountsEditor({
  deck,
  mode,
  onChangeAccounts,
  onChangeBreakdown,
}: AccountsEditorProps) {
  const { accounts } = deck.accountBreakdown;
  const { categories } = deck.netWorthBreakdown;
  const breakdown = computeNetWorthBreakdown(accounts, categories);

  return (
    <div className="ed-stack">
      <div className="ed-balance-bar is-ok">
        <span>{accounts.length} accounts</span>
        <span>Total NW</span>
        <strong>{formatCurrency(breakdown.total)}</strong>
      </div>

      {/* Categories section */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">
            {mode === 'breakdown' ? 'Donut Categories (auto-summed)' : 'Category Rollups'}
          </span>
          <button
            type="button"
            className="ed-text-btn"
            onClick={() =>
              onChangeBreakdown({
                ...deck.netWorthBreakdown,
                categories: [
                  ...categories,
                  {
                    id: `cat-${Date.now()}`,
                    label: 'New Category',
                    color: '#6B86A0',
                    extraAmount: 0,
                  },
                ],
              })
            }
          >
            <Plus size={13} /> Add
          </button>
        </div>
        <div className="ed-stack">
          {categories.map((cat, idx) => {
            const slice = breakdown.slices.find((s) => s.id === cat.id);
            return (
              <div key={cat.id} className="ed-bullet-card">
                <div className="ed-row">
                  <input
                    type="color"
                    className="ed-color-input"
                    value={cat.color}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, color: e.target.value };
                      onChangeBreakdown({ ...deck.netWorthBreakdown, categories: next });
                    }}
                  />
                  <input
                    type="text"
                    className="ed-input ed-input--sm"
                    value={cat.label}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, label: e.target.value };
                      onChangeBreakdown({ ...deck.netWorthBreakdown, categories: next });
                    }}
                  />
                  <span className="ed-computed-pill">
                    {slice ? `${formatCurrency(slice.value)} (${(slice.percentage * 100).toFixed(0)}%)` : '$0'}
                  </span>
                  <button
                    type="button"
                    className="ed-icon-btn ed-icon-btn--danger"
                    onClick={() =>
                      onChangeBreakdown({
                        ...deck.netWorthBreakdown,
                        categories: categories.filter((_, i) => i !== idx),
                      })
                    }
                    title="Delete category"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="ed-row" style={{ marginTop: 4 }}>
                  <span className="ed-mini-label">Extra manual $ (e.g. Home Equity)</span>
                  <input
                    type="number"
                    className="ed-input ed-input--sm ed-input--num"
                    value={cat.extraAmount ?? 0}
                    onChange={(e) => {
                      const next = [...categories];
                      const val = Number(e.target.value) || 0;
                      next[idx] = { ...cat, extraAmount: val === 0 ? undefined : val };
                      onChangeBreakdown({ ...deck.netWorthBreakdown, categories: next });
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Accounts list */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">Accounts</span>
          <button
            type="button"
            className="ed-text-btn"
            onClick={() =>
              onChangeAccounts({
                ...deck.accountBreakdown,
                accounts: [
                  ...accounts,
                  {
                    name: 'New Account',
                    balance: 0,
                    category: categories[0]?.id ?? 'cash',
                    color: BAR_COLORS[accounts.length % BAR_COLORS.length],
                  },
                ],
              })
            }
          >
            <Plus size={13} /> Add Account
          </button>
        </div>

        <div className="ed-stack">
          {accounts.map((acct, idx) => (
            <div key={idx} className="ed-bullet-card">
              <div className="ed-row">
                <input
                  type="color"
                  className="ed-color-input"
                  value={acct.color}
                  onChange={(e) => {
                    const next = [...accounts];
                    next[idx] = { ...acct, color: e.target.value };
                    onChangeAccounts({ ...deck.accountBreakdown, accounts: next });
                  }}
                />
                <input
                  type="text"
                  className="ed-input ed-input--sm"
                  value={acct.name}
                  onChange={(e) => {
                    const next = [...accounts];
                    next[idx] = { ...acct, name: e.target.value };
                    onChangeAccounts({ ...deck.accountBreakdown, accounts: next });
                  }}
                />
                <input
                  type="number"
                  className="ed-input ed-input--sm ed-input--num"
                  value={acct.balance}
                  onChange={(e) => {
                    const next = [...accounts];
                    next[idx] = { ...acct, balance: Number(e.target.value) || 0 };
                    onChangeAccounts({ ...deck.accountBreakdown, accounts: next });
                  }}
                />
                <button
                  type="button"
                  className="ed-icon-btn ed-icon-btn--danger"
                  onClick={() =>
                    onChangeAccounts({
                      ...deck.accountBreakdown,
                      accounts: accounts.filter((_, i) => i !== idx),
                    })
                  }
                  title="Delete account"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="ed-row" style={{ marginTop: 4 }}>
                <span className="ed-mini-label">Category</span>
                <select
                  className="ed-input ed-input--sm"
                  value={acct.category}
                  onChange={(e) => {
                    const next = [...accounts];
                    next[idx] = { ...acct, category: e.target.value };
                    onChangeAccounts({ ...deck.accountBreakdown, accounts: next });
                  }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
