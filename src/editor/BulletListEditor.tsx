import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { BulletItem } from '../data/schema';

interface BulletListEditorProps {
  label?: string;
  items: BulletItem[];
  allowNested?: boolean;
  onChange: (next: BulletItem[]) => void;
}

export function BulletListEditor({
  label = 'Bullets',
  items,
  allowNested = false,
  onChange,
}: BulletListEditorProps) {
  const updateItem = (idx: number, nextItem: BulletItem) => {
    const next = [...items];
    next[idx] = nextItem;
    onChange(next);
  };

  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  return (
    <div className="ed-section">
      <div className="ed-section-header">
        <span className="ed-label">{label}</span>
        <button
          type="button"
          className="ed-text-btn"
          onClick={() => onChange([...items, 'New bullet point'])}
        >
          <Plus size={13} /> Add
        </button>
      </div>

      <div className="ed-stack">
        {items.map((item, idx) => {
          const isObj = typeof item === 'object' && item !== null;
          const text = isObj ? item.text : item;
          const children = isObj ? item.children ?? [] : [];

          return (
            <div key={idx} className="ed-bullet-card">
              <div className="ed-row">
                <input
                  type="text"
                  className="ed-input"
                  value={text}
                  onChange={(e) => {
                    if (isObj) updateItem(idx, { ...item, text: e.target.value });
                    else updateItem(idx, e.target.value);
                  }}
                />
                <button
                  type="button"
                  className="ed-icon-btn"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  title="Move up"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="ed-icon-btn"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  title="Move down"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  className="ed-icon-btn ed-icon-btn--danger"
                  onClick={() => removeItem(idx)}
                  title="Delete bullet"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {allowNested && (
                <div className="ed-nested-area">
                  {children.map((child, cIdx) => (
                    <div key={cIdx} className="ed-row">
                      <span className="ed-bullet-dot">•</span>
                      <input
                        type="text"
                        className="ed-input ed-input--sm"
                        value={child}
                        onChange={(e) => {
                          const nextChildren = [...children];
                          nextChildren[cIdx] = e.target.value;
                          updateItem(idx, { text, children: nextChildren });
                        }}
                      />
                      <button
                        type="button"
                        className="ed-icon-btn ed-icon-btn--danger"
                        onClick={() => {
                          const nextChildren = children.filter((_, i) => i !== cIdx);
                          updateItem(
                            idx,
                            nextChildren.length > 0 ? { text, children: nextChildren } : text
                          );
                        }}
                        title="Remove sub-bullet"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="ed-sub-add"
                    onClick={() =>
                      updateItem(idx, { text, children: [...children, 'Sub-item'] })
                    }
                  >
                    + Add sub-bullet
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
