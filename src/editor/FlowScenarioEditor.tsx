import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { computeFlowGraph, formatCurrency } from '../data/calculations';
import type { FlowItem, FlowScenarioConfig } from '../data/schema';

const QUICK_COLORS = ['#6B86A0', '#5E9486', '#4F8478', '#C9A46B', '#D9786A', '#8A8EA8', '#52C48D', '#5CAFC8', '#E5CA73', '#DF9671'];

function clearAutoRemainders(items: FlowItem[]): FlowItem[] {
  return items.map((item) => ({
    ...item,
    autoRemainder: false,
    children: item.children ? clearAutoRemainders(item.children) : undefined,
  }));
}

interface FlowScenarioEditorProps {
  scenarios: FlowScenarioConfig[];
  activeScenarioIdx: number;
  onSelectScenario: (idx: number) => void;
  onChangeScenarios: (next: FlowScenarioConfig[]) => void;
}

export function FlowScenarioEditor({
  scenarios,
  activeScenarioIdx,
  onSelectScenario,
  onChangeScenarios,
}: FlowScenarioEditorProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(() => new Set([1, 3]));
  const safeIdx = Math.max(0, Math.min(activeScenarioIdx, scenarios.length - 1));
  const scenario = scenarios[safeIdx];

  if (!scenario) return null;

  const graph = computeFlowGraph(scenario);
  const balanced = Math.abs(graph.imbalance) < 0.01;

  const updateScenario = (updater: (prev: FlowScenarioConfig) => FlowScenarioConfig) => {
    const next = [...scenarios];
    next[safeIdx] = updater(scenario);
    onChangeScenarios(next);
  };

  const toggleGroup = (idx: number) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const addScenario = () => {
    const copy: FlowScenarioConfig = {
      ...JSON.parse(JSON.stringify(scenario)),
      id: `flow-${Date.now()}`,
      titleLines: ['Flow Diagram', '(New Scenario)'],
    };
    onChangeScenarios([...scenarios, copy]);
    onSelectScenario(scenarios.length);
  };

  const setExclusiveAutoRemainder = (groupIdx: number, childIdx?: number) => {
    updateScenario((prev) => {
      const cleared = clearAutoRemainders(prev.outflows);
      if (childIdx === undefined) {
        cleared[groupIdx] = { ...cleared[groupIdx], autoRemainder: true, amount: undefined };
      } else {
        const children = [...(cleared[groupIdx].children ?? [])];
        children[childIdx] = { ...children[childIdx], autoRemainder: true, amount: undefined };
        cleared[groupIdx] = { ...cleared[groupIdx], children };
      }
      return { ...prev, outflows: cleared };
    });
  };

  return (
    <div className="ed-stack">
      {/* Scenario Tabs */}
      <div className="ed-scenario-tabs">
        {scenarios.map((sc, idx) => (
          <button
            key={sc.id ?? idx}
            type="button"
            className={idx === safeIdx ? 'ed-chip is-active' : 'ed-chip'}
            onClick={() => onSelectScenario(idx)}
          >
            {sc.titleLines.length > 2 ? sc.titleLines[2].replace(/[()]/g, '') : `Scenario ${idx + 1}`}
          </button>
        ))}
        <button type="button" className="ed-chip ed-chip--add" onClick={addScenario}>
          <Plus size={12} /> Scenario
        </button>
      </div>

      {/* Balance Status Pill */}
      <div className={balanced ? 'ed-balance-bar is-ok' : 'ed-balance-bar is-warn'}>
        <span>In: {formatCurrency(graph.totalIncome)}</span>
        <span>Out: {formatCurrency(graph.totalOutflows)}</span>
        <strong>{balanced ? 'Balanced ✓' : `Off by ${formatCurrency(graph.imbalance)}`}</strong>
      </div>

      {/* Titles & Hub */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">Title Lines (one per line)</span>
          {scenarios.length > 1 && (
            <button
              type="button"
              className="ed-text-btn ed-text-btn--danger"
              onClick={() => {
                const next = scenarios.filter((_, i) => i !== safeIdx);
                onChangeScenarios(next);
                onSelectScenario(Math.max(0, safeIdx - 1));
              }}
            >
              <Trash2 size={12} /> Remove Scenario
            </button>
          )}
        </div>
        <textarea
          className="ed-textarea"
          rows={2}
          value={scenario.titleLines.join('\n')}
          onChange={(e) =>
            updateScenario((prev) => ({
              ...prev,
              titleLines: e.target.value.split('\n'),
            }))
          }
        />
        <div className="ed-row" style={{ marginTop: 6 }}>
          <span className="ed-mini-label" style={{ minWidth: 74 }}>Hub Label</span>
          <input
            type="text"
            className="ed-input ed-input--sm"
            value={scenario.totalNodeLabel ?? 'Total Income'}
            onChange={(e) =>
              updateScenario((prev) => ({ ...prev, totalNodeLabel: e.target.value }))
            }
          />
          <input
            type="color"
            className="ed-color-input"
            value={scenario.totalNodeColor ?? '#52C48D'}
            onChange={(e) =>
              updateScenario((prev) => ({ ...prev, totalNodeColor: e.target.value }))
            }
            title="Total Income hub color"
          />
        </div>
      </div>

      {/* Incomes */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">Incomes ({formatCurrency(graph.totalIncome)})</span>
          <button
            type="button"
            className="ed-text-btn"
            onClick={() =>
              updateScenario((prev) => ({
                ...prev,
                incomes: [
                  ...prev.incomes,
                  {
                    label: 'New Income',
                    amount: 0,
                    color: QUICK_COLORS[prev.incomes.length % QUICK_COLORS.length],
                  },
                ],
              }))
            }
          >
            <Plus size={13} /> Add
          </button>
        </div>
        <div className="ed-stack">
          {scenario.incomes.map((inc, idx) => (
            <div key={idx} className="ed-row">
              <input
                type="color"
                className="ed-color-input"
                value={inc.color ?? '#6B86A0'}
                onChange={(e) => {
                  const next = [...scenario.incomes];
                  next[idx] = { ...inc, color: e.target.value };
                  updateScenario((prev) => ({ ...prev, incomes: next }));
                }}
              />
              <input
                type="text"
                className="ed-input ed-input--sm"
                value={inc.label}
                onChange={(e) => {
                  const next = [...scenario.incomes];
                  next[idx] = { ...inc, label: e.target.value };
                  updateScenario((prev) => ({ ...prev, incomes: next }));
                }}
              />
              <input
                type="number"
                className="ed-input ed-input--sm ed-input--num"
                value={inc.amount}
                onChange={(e) => {
                  const next = [...scenario.incomes];
                  next[idx] = { ...inc, amount: Number(e.target.value) || 0 };
                  updateScenario((prev) => ({ ...prev, incomes: next }));
                }}
              />
              <button
                type="button"
                className="ed-icon-btn ed-icon-btn--danger"
                onClick={() =>
                  updateScenario((prev) => ({
                    ...prev,
                    incomes: prev.incomes.filter((_, i) => i !== idx),
                  }))
                }
                title="Remove income"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Outflows */}
      <div className="ed-section">
        <div className="ed-section-header">
          <span className="ed-label">Outflows & Categories</span>
          <button
            type="button"
            className="ed-text-btn"
            onClick={() =>
              updateScenario((prev) => ({
                ...prev,
                outflows: [
                  ...prev.outflows,
                  {
                    label: 'New Category',
                    amount: 0,
                    color: QUICK_COLORS[prev.outflows.length % QUICK_COLORS.length],
                  },
                ],
              }))
            }
          >
            <Plus size={13} /> Add
          </button>
        </div>

        <div className="ed-stack">
          {scenario.outflows.map((out, oIdx) => {
            const hasChildren = Array.isArray(out.children) && out.children.length > 0;
            const isOpen = expandedGroups.has(oIdx);
            const nodeMatch = graph.nodes.find((n) => n.column === 2 && n.label === out.label);
            const groupTotal = nodeMatch?.value ?? out.amount ?? 0;

            return (
              <div key={oIdx} className="ed-flow-group">
                <div className="ed-row">
                  {hasChildren ? (
                    <button
                      type="button"
                      className="ed-icon-btn"
                      onClick={() => toggleGroup(oIdx)}
                      title={isOpen ? 'Collapse' : 'Expand'}
                    >
                      {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </button>
                  ) : (
                    <span style={{ width: 24, flexShrink: 0 }} />
                  )}
                  <input
                    type="color"
                    className="ed-color-input"
                    value={out.color ?? '#5E9486'}
                    onChange={(e) => {
                      const next = [...scenario.outflows];
                      next[oIdx] = { ...out, color: e.target.value };
                      updateScenario((prev) => ({ ...prev, outflows: next }));
                    }}
                  />
                  <input
                    type="text"
                    className="ed-input ed-input--sm"
                    value={out.label}
                    onChange={(e) => {
                      const next = [...scenario.outflows];
                      next[oIdx] = { ...out, label: e.target.value };
                      updateScenario((prev) => ({ ...prev, outflows: next }));
                    }}
                  />
                  {hasChildren ? (
                    <span className="ed-computed-pill">{formatCurrency(groupTotal)}</span>
                  ) : (
                    <input
                      type="number"
                      className="ed-input ed-input--sm ed-input--num"
                      disabled={Boolean(out.autoRemainder)}
                      value={out.autoRemainder ? Math.round(groupTotal) : out.amount ?? 0}
                      onChange={(e) => {
                        const next = [...scenario.outflows];
                        next[oIdx] = {
                          ...out,
                          amount: Number(e.target.value) || 0,
                          autoRemainder: false,
                        };
                        updateScenario((prev) => ({ ...prev, outflows: next }));
                      }}
                    />
                  )}
                  <button
                    type="button"
                    className="ed-icon-btn ed-icon-btn--danger"
                    onClick={() =>
                      updateScenario((prev) => ({
                        ...prev,
                        outflows: prev.outflows.filter((_, i) => i !== oIdx),
                      }))
                    }
                    title="Delete category"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                {!hasChildren && (
                  <div className="ed-flow-group__meta">
                    <label className="ed-check-label">
                      <input
                        type="checkbox"
                        checked={Boolean(out.autoRemainder)}
                        onChange={(e) => {
                          if (e.target.checked) setExclusiveAutoRemainder(oIdx);
                          else {
                            const next = [...scenario.outflows];
                            next[oIdx] = { ...out, autoRemainder: false, amount: Math.round(groupTotal) };
                            updateScenario((prev) => ({ ...prev, outflows: next }));
                          }
                        }}
                      />
                      Auto-balance
                    </label>
                    <button
                      type="button"
                      className="ed-sub-add"
                      onClick={() => {
                        const next = [...scenario.outflows];
                        next[oIdx] = {
                          ...out,
                          amount: undefined,
                          autoRemainder: false,
                          children: [
                            { label: 'Sub-item', amount: out.amount ?? 0, color: out.color },
                          ],
                        };
                        updateScenario((prev) => ({ ...prev, outflows: next }));
                        setExpandedGroups((prev) => new Set(prev).add(oIdx));
                      }}
                    >
                      + Split into sub-items
                    </button>
                  </div>
                )}

                {hasChildren && isOpen && (
                  <div className="ed-flow-children">
                    {(out.children ?? []).map((child, cIdx) => {
                      const cNode = graph.nodes.find(
                        (n) => n.column === 3 && n.parentLabel === out.label && n.label === child.label
                      );
                      const childVal = child.autoRemainder ? cNode?.value ?? 0 : child.amount ?? 0;

                      return (
                        <div key={cIdx} className="ed-flow-child">
                          <div className="ed-row">
                            <input
                              type="color"
                              className="ed-color-input"
                              value={child.color ?? out.color ?? '#5E9486'}
                              onChange={(e) => {
                                const children = [...(out.children ?? [])];
                                children[cIdx] = { ...child, color: e.target.value };
                                const next = [...scenario.outflows];
                                next[oIdx] = { ...out, children };
                                updateScenario((prev) => ({ ...prev, outflows: next }));
                              }}
                            />
                            <input
                              type="text"
                              className="ed-input ed-input--sm"
                              value={child.label}
                              onChange={(e) => {
                                const children = [...(out.children ?? [])];
                                children[cIdx] = { ...child, label: e.target.value };
                                const next = [...scenario.outflows];
                                next[oIdx] = { ...out, children };
                                updateScenario((prev) => ({ ...prev, outflows: next }));
                              }}
                            />
                            <input
                              type="number"
                              className="ed-input ed-input--sm ed-input--num"
                              disabled={Boolean(child.autoRemainder)}
                              value={child.autoRemainder ? Math.round(childVal) : child.amount ?? 0}
                              onChange={(e) => {
                                const children = [...(out.children ?? [])];
                                children[cIdx] = {
                                  ...child,
                                  amount: Number(e.target.value) || 0,
                                  autoRemainder: false,
                                };
                                const next = [...scenario.outflows];
                                next[oIdx] = { ...out, children };
                                updateScenario((prev) => ({ ...prev, outflows: next }));
                              }}
                            />
                            <button
                              type="button"
                              className="ed-icon-btn ed-icon-btn--danger"
                              onClick={() => {
                                const children = (out.children ?? []).filter((_, i) => i !== cIdx);
                                const next = [...scenario.outflows];
                                next[oIdx] =
                                  children.length > 0
                                    ? { ...out, children }
                                    : { ...out, children: undefined, amount: 0 };
                                updateScenario((prev) => ({ ...prev, outflows: next }));
                              }}
                              title="Remove sub-item"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          <label className="ed-check-label ed-check-label--indent">
                            <input
                              type="checkbox"
                              checked={Boolean(child.autoRemainder)}
                              onChange={(e) => {
                                if (e.target.checked) setExclusiveAutoRemainder(oIdx, cIdx);
                                else {
                                  const children = [...(out.children ?? [])];
                                  children[cIdx] = {
                                    ...child,
                                    autoRemainder: false,
                                    amount: Math.round(childVal),
                                  };
                                  const next = [...scenario.outflows];
                                  next[oIdx] = { ...out, children };
                                  updateScenario((prev) => ({ ...prev, outflows: next }));
                                }
                              }}
                            />
                            Auto-balance remaining income
                          </label>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      className="ed-sub-add"
                      onClick={() => {
                        const children = [
                          ...(out.children ?? []),
                          {
                            label: 'New Item',
                            amount: 0,
                            color: QUICK_COLORS[(out.children?.length ?? 0) % QUICK_COLORS.length],
                          },
                        ];
                        const next = [...scenario.outflows];
                        next[oIdx] = { ...out, children };
                        updateScenario((prev) => ({ ...prev, outflows: next }));
                      }}
                    >
                      + Add sub-item
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
