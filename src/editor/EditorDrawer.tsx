import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Image,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { FinancialReviewConfig, ThemePreset } from '../data/schema';
import { useDeck } from '../framework/DeckProvider';
import { AccountsEditor } from './AccountsEditor';
import { BulletListEditor } from './BulletListEditor';
import { downloadDeckTs, saveDeckToDisk } from './editorApi';
import { FlowScenarioEditor } from './FlowScenarioEditor';
import { NetWorthEditor } from './NetWorthEditor';
import { PhotosOverviewTab } from './PhotosOverviewTab';
import { PhotoStudioField } from './PhotoStudioField';

type EditorTab = 'slide' | 'photos' | 'setup';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function EditorDrawer() {
  const {
    decks,
    activeDeck,
    slides,
    slideIndex,
    isEditorOpen,
    isDirty,
    localSaveEnabled,
    setEditorOpen,
    goToSlide,
    updateActiveDeck,
    revertActiveDeck,
    markActiveDeckSaved,
    addNewDeck,
  } = useDeck();

  const [tab, setTab] = useState<EditorTab>('slide');
  const [toast, setToast] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showNewYear, setShowNewYear] = useState(false);
  const [newYearVal, setNewYearVal] = useState(String(new Date().getFullYear()));
  const [newYearLabel, setNewYearLabel] = useState('');
  const [newYearTheme, setNewYearTheme] = useState<ThemePreset>('ink-wash');

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!isEditorOpen) return null;

  const showToast = (msg: string) => setToast(msg);
  const currentSlide = slides[slideIndex];
  const slideId = currentSlide?.id ?? 'cover';
  const flowIdx = activeDeck.flowDiagrams.findIndex(
    (sc, idx) => (sc.id ?? `flow-${idx + 1}`) === slideId
  );

  const handleSave = async () => {
    if (activeDeck.isExample) {
      setShowNewYear(true);
      setNewYearLabel(`${newYearVal} — My Family`);
      showToast('Example Template is protected — save it as a New Year copy!');
      return;
    }

    if (!localSaveEnabled) {
      downloadDeckTs(activeDeck);
      showToast(`Downloaded ${activeDeck.id}.ts (place in src/data/personal/)`);
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveDeckToDisk(activeDeck.id, activeDeck);
      if (res.ok) {
        markActiveDeckSaved();
        showToast(`Saved to ${res.path ?? `src/data/personal/${activeDeck.id}.ts`}`);
      } else {
        showToast(res.error ?? 'Save failed');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNewYear = () => {
    const parsedYear = Number.parseInt(newYearVal, 10) || new Date().getFullYear();
    const rawId = `${parsedYear}`;
    const existingIds = new Set(decks.map((d) => d.id));
    const uniqueId = existingIds.has(rawId) ? `${rawId}-${Date.now().toString().slice(-4)}` : rawId;
    const label = newYearLabel.trim() || `${parsedYear} — Family Review`;

    const base = JSON.parse(JSON.stringify(activeDeck)) as FinancialReviewConfig;
    delete base.isExample;

    const nextDeck: FinancialReviewConfig = {
      ...base,
      id: uniqueId,
      year: parsedYear,
      label,
      themePreset: newYearTheme,
      cover: {
        ...base.cover,
        date: { month: 'January', day: 2, year: parsedYear + 1 },
        heroImage:
          newYearTheme === 'ink-wash'
            ? '/assets/themes/ink-wash/hero-cover.png'
            : '/assets/example/forest-hero.svg',
      },
      closing: {
        ...base.closing,
        heroImage:
          newYearTheme === 'ink-wash'
            ? '/assets/themes/ink-wash/hero-closing.png'
            : '/assets/example/forest-hero.svg',
      },
      yearInReview: { ...base.yearInReview, title: `${parsedYear} Year-in-Review` },
      goals: { ...base.goals, titleLines: ['Goals for', `${parsedYear + 1}`] },
    };

    addNewDeck(nextDeck);
    setShowNewYear(false);
    showToast(`Created "${label}" — click Save to write to src/data/personal/${uniqueId}.ts`);
  };

  const renderCurrentSlideForm = () => {
    const isExample = Boolean(activeDeck.isExample);

    if (slideId === 'cover') {
      const dateObj =
        typeof activeDeck.cover.date === 'string'
          ? { month: 'January', day: 1, year: activeDeck.year + 1 }
          : activeDeck.cover.date;
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Title Lines (one per line)</label>
            <textarea
              className="ed-textarea"
              rows={2}
              value={activeDeck.cover.titleLines.join('\n')}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  cover: { ...prev.cover, titleLines: e.target.value.split('\n') },
                }))
              }
            />
          </div>

          <div className="ed-section">
            <label className="ed-label">Cover Date</label>
            <div className="ed-row">
              <select
                className="ed-input"
                value={dateObj.month}
                onChange={(e) =>
                  updateActiveDeck((prev) => ({
                    ...prev,
                    cover: {
                      ...prev.cover,
                      date: { ...dateObj, month: e.target.value },
                    },
                  }))
                }
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={31}
                className="ed-input ed-input--num"
                style={{ maxWidth: 68 }}
                value={dateObj.day}
                onChange={(e) =>
                  updateActiveDeck((prev) => ({
                    ...prev,
                    cover: {
                      ...prev.cover,
                      date: { ...dateObj, day: Number(e.target.value) || 1 },
                    },
                  }))
                }
              />
              <input
                type="number"
                className="ed-input ed-input--num"
                style={{ maxWidth: 86 }}
                value={dateObj.year}
                onChange={(e) =>
                  updateActiveDeck((prev) => ({
                    ...prev,
                    cover: {
                      ...prev.cover,
                      date: { ...dateObj, year: Number(e.target.value) || activeDeck.year },
                    },
                  }))
                }
              />
            </div>
          </div>

          <PhotoStudioField
            label="Cover Backdrop"
            slotKey="cover-hero"
            deckId={activeDeck.id}
            photo={{ src: activeDeck.cover.heroImage, alt: 'Cover backdrop' }}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            showHeroPresets
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                cover: { ...prev.cover, heroImage: p.src },
              }))
            }
            onToast={showToast}
          />
        </div>
      );
    }

    if (slideId === 'year-in-review') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Slide Title</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.yearInReview.title}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  yearInReview: { ...prev.yearInReview, title: e.target.value },
                }))
              }
            />
          </div>
          <BulletListEditor
            label="Highlights"
            allowNested
            items={activeDeck.yearInReview.bullets}
            onChange={(bullets) =>
              updateActiveDeck((prev) => ({
                ...prev,
                yearInReview: { ...prev.yearInReview, bullets },
              }))
            }
          />
          <PhotoStudioField
            label="Top Photo"
            slotKey="review-1"
            deckId={activeDeck.id}
            photo={activeDeck.yearInReview.photos[0]}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                yearInReview: {
                  ...prev.yearInReview,
                  photos: [p, prev.yearInReview.photos[1]],
                },
              }))
            }
            onToast={showToast}
          />
          <PhotoStudioField
            label="Bottom Photo"
            slotKey="review-2"
            deckId={activeDeck.id}
            photo={activeDeck.yearInReview.photos[1]}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                yearInReview: {
                  ...prev.yearInReview,
                  photos: [prev.yearInReview.photos[0], p],
                },
              }))
            }
            onToast={showToast}
          />
        </div>
      );
    }

    if (slideId === 'tailwinds') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Slide Title</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.tailwinds.title}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  tailwinds: { ...prev.tailwinds, title: e.target.value },
                }))
              }
            />
          </div>
          <BulletListEditor
            items={activeDeck.tailwinds.bullets}
            onChange={(bullets) =>
              updateActiveDeck((prev) => ({
                ...prev,
                tailwinds: { ...prev.tailwinds, bullets },
              }))
            }
          />
          <PhotoStudioField
            label="Featured Photo"
            slotKey="tailwinds"
            deckId={activeDeck.id}
            photo={activeDeck.tailwinds.photo}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(photo) =>
              updateActiveDeck((prev) => ({
                ...prev,
                tailwinds: { ...prev.tailwinds, photo },
              }))
            }
            onToast={showToast}
          />
        </div>
      );
    }

    if (flowIdx >= 0) {
      return (
        <FlowScenarioEditor
          scenarios={activeDeck.flowDiagrams}
          activeScenarioIdx={flowIdx}
          onSelectScenario={(idx) => goToSlide(3 + idx)}
          onChangeScenarios={(flowDiagrams) =>
            updateActiveDeck((prev) => ({ ...prev, flowDiagrams }))
          }
        />
      );
    }

    if (slideId === 'net-worth') {
      return (
        <NetWorthEditor
          deck={activeDeck}
          localSaveEnabled={localSaveEnabled}
          onChange={(netWorth) => updateActiveDeck((prev) => ({ ...prev, netWorth }))}
          onToast={showToast}
        />
      );
    }

    if (slideId === 'net-worth-breakdown') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Slide Title</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.netWorthBreakdown.title}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  netWorthBreakdown: { ...prev.netWorthBreakdown, title: e.target.value },
                }))
              }
            />
          </div>
          <PhotoStudioField
            label="Portrait Photo"
            slotKey="networth-photo"
            deckId={activeDeck.id}
            photo={activeDeck.netWorthBreakdown.photo}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(photo) =>
              updateActiveDeck((prev) => ({
                ...prev,
                netWorthBreakdown: { ...prev.netWorthBreakdown, photo },
              }))
            }
            onToast={showToast}
          />
          <AccountsEditor
            deck={activeDeck}
            mode="breakdown"
            onChangeAccounts={(accountBreakdown) =>
              updateActiveDeck((prev) => ({ ...prev, accountBreakdown }))
            }
            onChangeBreakdown={(netWorthBreakdown) =>
              updateActiveDeck((prev) => ({ ...prev, netWorthBreakdown }))
            }
          />
        </div>
      );
    }

    if (slideId === 'account-breakdown') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Slide Title</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.accountBreakdown.title}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  accountBreakdown: { ...prev.accountBreakdown, title: e.target.value },
                }))
              }
            />
          </div>
          <AccountsEditor
            deck={activeDeck}
            mode="accounts"
            onChangeAccounts={(accountBreakdown) =>
              updateActiveDeck((prev) => ({ ...prev, accountBreakdown }))
            }
            onChangeBreakdown={(netWorthBreakdown) =>
              updateActiveDeck((prev) => ({ ...prev, netWorthBreakdown }))
            }
          />
        </div>
      );
    }

    if (slideId === 'goals') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Title Lines (one per line)</label>
            <textarea
              className="ed-textarea"
              rows={2}
              value={activeDeck.goals.titleLines.join('\n')}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  goals: { ...prev.goals, titleLines: e.target.value.split('\n') },
                }))
              }
            />
          </div>

          <div className="ed-section">
            <div className="ed-section-header">
              <span className="ed-label">Goals</span>
              <button
                type="button"
                className="ed-text-btn"
                onClick={() =>
                  updateActiveDeck((prev) => ({
                    ...prev,
                    goals: {
                      ...prev.goals,
                      items: [
                        ...prev.goals.items,
                        {
                          title: `Goal ${prev.goals.items.length + 1}`,
                          description: 'Describe this goal.',
                          photo: { src: '', alt: `Add goal-${prev.goals.items.length + 1}.jpg` },
                        },
                      ],
                    },
                  }))
                }
              >
                <Plus size={13} /> Add Goal
              </button>
            </div>
            <div className="ed-stack">
              {activeDeck.goals.items.map((goal, idx) => (
                <div key={idx} className="ed-goal-card">
                  <div className="ed-row">
                    <input
                      type="text"
                      className="ed-input"
                      value={goal.title}
                      onChange={(e) =>
                        updateActiveDeck((prev) => {
                          const items = [...prev.goals.items];
                          items[idx] = { ...items[idx], title: e.target.value };
                          return { ...prev, goals: { ...prev.goals, items } };
                        })
                      }
                    />
                    {activeDeck.goals.items.length > 1 && (
                      <button
                        type="button"
                        className="ed-icon-btn ed-icon-btn--danger"
                        title="Remove goal"
                        onClick={() =>
                          updateActiveDeck((prev) => ({
                            ...prev,
                            goals: {
                              ...prev.goals,
                              items: prev.goals.items.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <textarea
                    className="ed-textarea"
                    rows={2}
                    value={goal.description}
                    onChange={(e) =>
                      updateActiveDeck((prev) => {
                        const items = [...prev.goals.items];
                        items[idx] = { ...items[idx], description: e.target.value };
                        return { ...prev, goals: { ...prev.goals, items } };
                      })
                    }
                  />
                  <PhotoStudioField
                    label={`Goal ${idx + 1} Photo`}
                    slotKey={`goal-${idx + 1}`}
                    deckId={activeDeck.id}
                    photo={goal.photo}
                    isExampleDeck={isExample}
                    localSaveEnabled={localSaveEnabled}
                    onChange={(photo) =>
                      updateActiveDeck((prev) => {
                        const items = [...prev.goals.items];
                        items[idx] = { ...items[idx], photo };
                        return { ...prev, goals: { ...prev.goals, items } };
                      })
                    }
                    onToast={showToast}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (slideId === 'headwinds') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Slide Title</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.headwinds.title}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  headwinds: { ...prev.headwinds, title: e.target.value },
                }))
              }
            />
          </div>
          <BulletListEditor
            items={activeDeck.headwinds.bullets}
            onChange={(bullets) =>
              updateActiveDeck((prev) => ({
                ...prev,
                headwinds: { ...prev.headwinds, bullets },
              }))
            }
          />
          <PhotoStudioField
            label="Top Collage Photo"
            slotKey="headwinds-1"
            deckId={activeDeck.id}
            photo={activeDeck.headwinds.photos[0]}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                headwinds: {
                  ...prev.headwinds,
                  photos: [p, prev.headwinds.photos[1]],
                },
              }))
            }
            onToast={showToast}
          />
          <PhotoStudioField
            label="Bottom Collage Photo"
            slotKey="headwinds-2"
            deckId={activeDeck.id}
            photo={activeDeck.headwinds.photos[1]}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                headwinds: {
                  ...prev.headwinds,
                  photos: [prev.headwinds.photos[0], p],
                },
              }))
            }
            onToast={showToast}
          />
        </div>
      );
    }

    if (slideId === 'closing') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Closing Message (one per line)</label>
            <textarea
              className="ed-textarea"
              rows={2}
              value={activeDeck.closing.messageLines.join('\n')}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  closing: { ...prev.closing, messageLines: e.target.value.split('\n') },
                }))
              }
            />
            <label className="ed-label" style={{ marginTop: 8 }}>Footer Line</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.closing.footer}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  closing: { ...prev.closing, footer: e.target.value },
                }))
              }
            />
          </div>
          <PhotoStudioField
            label="Closing Backdrop"
            slotKey="closing-hero"
            deckId={activeDeck.id}
            photo={{ src: activeDeck.closing.heroImage, alt: 'Closing backdrop' }}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            showHeroPresets
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                closing: { ...prev.closing, heroImage: p.src },
              }))
            }
            onToast={showToast}
          />
        </div>
      );
    }

    if (slideId === 'dinner-activity') {
      return (
        <div className="ed-stack">
          <div className="ed-section">
            <label className="ed-label">Slide Title</label>
            <input
              type="text"
              className="ed-input"
              value={activeDeck.dinnerActivity.title}
              onChange={(e) =>
                updateActiveDeck((prev) => ({
                  ...prev,
                  dinnerActivity: { ...prev.dinnerActivity, title: e.target.value },
                }))
              }
            />
          </div>
          <BulletListEditor
            label="Prompts"
            items={activeDeck.dinnerActivity.bullets}
            onChange={(bullets) =>
              updateActiveDeck((prev) => ({
                ...prev,
                dinnerActivity: { ...prev.dinnerActivity, bullets },
              }))
            }
          />
          <PhotoStudioField
            label="Top Photo"
            slotKey="dinner-1"
            deckId={activeDeck.id}
            photo={activeDeck.dinnerActivity.photos[0]}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                dinnerActivity: {
                  ...prev.dinnerActivity,
                  photos: [p, prev.dinnerActivity.photos[1]],
                },
              }))
            }
            onToast={showToast}
          />
          <PhotoStudioField
            label="Bottom Photo"
            slotKey="dinner-2"
            deckId={activeDeck.id}
            photo={activeDeck.dinnerActivity.photos[1]}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            onChange={(p) =>
              updateActiveDeck((prev) => ({
                ...prev,
                dinnerActivity: {
                  ...prev.dinnerActivity,
                  photos: [prev.dinnerActivity.photos[0], p],
                },
              }))
            }
            onToast={showToast}
          />
        </div>
      );
    }

    return null;
  };

  return (
    <aside className="editor-drawer" aria-label="Presentation Studio Editor">
      {/* Header */}
      <div className="ed-header">
        <div className="ed-header__title-wrap">
          <div className="ed-header__title">
            Studio
            {isDirty && <span className="ed-dirty-pill">Unsaved</span>}
          </div>
          <div className="ed-header__subtitle">
            {activeDeck.label} · {localSaveEnabled ? 'Local save on' : 'Download mode'}
          </div>
        </div>
        <button
          type="button"
          className="ed-icon-btn"
          onClick={() => setEditorOpen(false)}
          title="Close Studio (E or Esc)"
          aria-label="Close editor"
        >
          <X size={16} />
        </button>
      </div>

      {/* Action Bar */}
      <div className="ed-actions">
        <button
          type="button"
          className="ed-btn ed-btn--primary"
          onClick={() => void handleSave()}
          disabled={isSaving}
        >
          {isSaving ? (
            'Saving…'
          ) : localSaveEnabled && !activeDeck.isExample ? (
            <>
              <Save size={14} /> Save
            </>
          ) : (
            <>
              <Download size={14} /> {activeDeck.isExample ? 'Save Copy' : 'Export .ts'}
            </>
          )}
        </button>
        <button
          type="button"
          className="ed-btn ed-btn--secondary"
          onClick={() => {
            revertActiveDeck();
            showToast('Reverted unsaved changes');
          }}
          disabled={!isDirty}
          title="Revert unsaved edits"
        >
          <RotateCcw size={13} /> Revert
        </button>
        <button
          type="button"
          className="ed-btn ed-btn--secondary"
          onClick={() => downloadDeckTs(activeDeck)}
          title="Download TypeScript config file"
        >
          <Download size={13} />
        </button>
        <button
          type="button"
          className="ed-btn ed-btn--secondary"
          onClick={() => {
            setNewYearLabel(`${newYearVal} — My Family`);
            setShowNewYear((v) => !v);
          }}
          title="Create new year deck"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Inline New Year Creator */}
      {showNewYear && (
        <div className="ed-new-year-box">
          <div className="ed-section-header">
            <span className="ed-label">Create New Year Copy</span>
            <button type="button" className="ed-icon-btn" onClick={() => setShowNewYear(false)}>
              <X size={13} />
            </button>
          </div>
          <div className="ed-row">
            <input
              type="number"
              className="ed-input ed-input--sm ed-input--num"
              style={{ maxWidth: 82 }}
              value={newYearVal}
              onChange={(e) => setNewYearVal(e.target.value)}
              placeholder="Year"
            />
            <input
              type="text"
              className="ed-input ed-input--sm"
              value={newYearLabel}
              onChange={(e) => setNewYearLabel(e.target.value)}
              placeholder="e.g. 2027 — Evergreen Family"
            />
          </div>
          <div className="ed-row" style={{ marginTop: 6 }}>
            <select
              className="ed-input ed-input--sm"
              value={newYearTheme}
              onChange={(e) => setNewYearTheme(e.target.value as ThemePreset)}
            >
              <option value="ink-wash">Theme: Ink Wash (Light)</option>
              <option value="evergreen">Theme: Evergreen (Dark)</option>
            </select>
            <button
              type="button"
              className="ed-btn ed-btn--primary"
              onClick={handleCreateNewYear}
            >
              Create
            </button>
          </div>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="ed-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'slide'}
          className={tab === 'slide' ? 'ed-tab is-active' : 'ed-tab'}
          onClick={() => setTab('slide')}
        >
          <SlidersHorizontal size={13} /> Slide
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'photos'}
          className={tab === 'photos' ? 'ed-tab is-active' : 'ed-tab'}
          onClick={() => setTab('photos')}
        >
          <Image size={13} /> Photos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'setup'}
          className={tab === 'setup' ? 'ed-tab is-active' : 'ed-tab'}
          onClick={() => setTab('setup')}
        >
          <Settings2 size={13} /> Setup
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="ed-body">
        {tab === 'slide' && (
          <>
            <div className="ed-slide-picker">
              <span className="ed-mini-label">Editing Slide</span>
              <select
                className="ed-input ed-input--sm"
                value={slideIndex}
                onChange={(e) => goToSlide(Number(e.target.value))}
              >
                {slides.map((s, idx) => (
                  <option key={s.id} value={idx}>
                    {String(idx + 1).padStart(2, '0')} · {s.title}
                  </option>
                ))}
              </select>
            </div>
            {renderCurrentSlideForm()}
          </>
        )}

        {tab === 'photos' && (
          <PhotosOverviewTab
            deck={activeDeck}
            localSaveEnabled={localSaveEnabled}
            onUpdateDeck={updateActiveDeck}
            onGoToSlide={(idx) => {
              goToSlide(idx);
              setTab('slide');
            }}
            onToast={showToast}
          />
        )}

        {tab === 'setup' && (
          <div className="ed-stack">
            <div className="ed-section">
              <label className="ed-label">Deck Label</label>
              <input
                type="text"
                className="ed-input"
                value={activeDeck.label}
                onChange={(e) =>
                  updateActiveDeck((prev) => ({ ...prev, label: e.target.value }))
                }
              />
              <label className="ed-label" style={{ marginTop: 8 }}>Year</label>
              <input
                type="number"
                className="ed-input ed-input--num"
                value={activeDeck.year}
                onChange={(e) =>
                  updateActiveDeck((prev) => ({
                    ...prev,
                    year: Number(e.target.value) || prev.year,
                  }))
                }
              />
            </div>

            <div className="ed-section">
              <label className="ed-label">Theme Preset</label>
              <div className="ed-theme-cards">
                <button
                  type="button"
                  className={
                    (activeDeck.themePreset ?? 'evergreen') === 'evergreen'
                      ? 'ed-theme-card is-active'
                      : 'ed-theme-card'
                  }
                  onClick={() =>
                    updateActiveDeck((prev) => ({ ...prev, themePreset: 'evergreen' }))
                  }
                >
                  <span
                    className="ed-theme-swatch"
                    style={{ background: 'linear-gradient(135deg, #233d36 60%, #dcfcc4 100%)' }}
                  />
                  <span>Evergreen</span>
                  <small>Dark forest</small>
                </button>
                <button
                  type="button"
                  className={
                    activeDeck.themePreset === 'ink-wash'
                      ? 'ed-theme-card is-active'
                      : 'ed-theme-card'
                  }
                  onClick={() =>
                    updateActiveDeck((prev) => ({ ...prev, themePreset: 'ink-wash' }))
                  }
                >
                  <span
                    className="ed-theme-swatch"
                    style={{ background: 'linear-gradient(135deg, #f7f9f8 55%, #6b86a0 85%, #e4786a 100%)' }}
                  />
                  <span>Ink Wash</span>
                  <small>Light sumi-e</small>
                </button>
              </div>
            </div>

            <div className="ed-section">
              <span className="ed-label">Keyboard Shortcuts</span>
              <div className="ed-hint">
                <code>E</code> Toggle Studio · <code>G</code> Overview Grid · <code>P</code> Export PDF · <code>← / →</code> Navigate
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="ed-toast" role="status" aria-live="polite">
          <Check size={14} /> {toast}
        </div>
      )}
    </aside>
  );
}
