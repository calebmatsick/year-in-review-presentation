import {
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Maximize2,
  Minimize2,
  Pencil,
  Printer,
  X,
} from 'lucide-react';
import { useDeck } from './DeckProvider';
import { ScaledSlideThumbnail } from './SlideStage';

export function DeckChrome() {
  const {
    decks,
    activeDeck,
    activeDeckId,
    slideIndex,
    totalSlides,
    isOverviewOpen,
    isEditorOpen,
    isFullscreen,
    isIdle,
    isDirty,
    selectDeck,
    prevSlide,
    nextSlide,
    toggleOverview,
    toggleEditor,
    toggleFullscreen,
    printDeck,
  } = useDeck();

  const chromeClass = [
    'deck-chrome',
    isIdle && !isOverviewOpen && !isEditorOpen ? 'is-idle' : '',
    isEditorOpen ? 'is-editor-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <nav className={chromeClass} aria-label="Presentation controls">
      <select
        className="chrome-select"
        aria-label="Select presentation year"
        value={activeDeckId}
        onChange={(e) => selectDeck(e.target.value)}
      >
        {decks.map((d) => (
          <option key={d.id} value={d.id}>
            {d.label}
            {d.isExample && !/example/i.test(d.label) ? ' (Example)' : ''}
          </option>
        ))}
      </select>

      <span className="chrome-divider" aria-hidden="true" />

      <button
        type="button"
        className="chrome-btn"
        onClick={prevSlide}
        disabled={slideIndex === 0}
        title="Previous slide (←)"
        aria-label="Previous slide"
      >
        <ChevronLeft size={18} />
      </button>

      <span className="chrome-counter" aria-live="polite">
        {slideIndex + 1} / {totalSlides}
      </span>

      <button
        type="button"
        className="chrome-btn"
        onClick={nextSlide}
        disabled={slideIndex >= totalSlides - 1}
        title="Next slide (→ or Space)"
        aria-label="Next slide"
      >
        <ChevronRight size={18} />
      </button>

      <span className="chrome-divider" aria-hidden="true" />

      <button
        type="button"
        className={isEditorOpen ? 'chrome-btn chrome-btn--active' : 'chrome-btn'}
        onClick={toggleEditor}
        title="Open Presentation Studio / Editor (E)"
        aria-label="Toggle editor"
        style={{ position: 'relative' }}
      >
        <Pencil size={15} />
        {isDirty && <span className="chrome-dirty-dot" aria-label="Unsaved changes" />}
      </button>

      <button
        type="button"
        className={isOverviewOpen ? 'chrome-btn chrome-btn--active' : 'chrome-btn'}
        onClick={toggleOverview}
        title="Slide overview grid (G)"
        aria-label="Toggle overview grid"
      >
        <Grid2x2 size={16} />
      </button>

      <button
        type="button"
        className="chrome-btn"
        onClick={printDeck}
        title="Export PDF / Print (P)"
        aria-label="Print or export PDF"
      >
        <Printer size={16} />
      </button>

      <button
        type="button"
        className="chrome-btn"
        onClick={toggleFullscreen}
        title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>

      <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
        Active deck: {activeDeck.label}
      </span>
    </nav>
  );
}

export function OverviewGrid() {
  const { activeDeck, slides, slideIndex, isOverviewOpen, setOverviewOpen, goToSlide } = useDeck();

  if (!isOverviewOpen) return null;

  return (
    <div className="overview-overlay" role="dialog" aria-modal="true" aria-label="Slide overview">
      <div className="overview-header">
        <div>
          <span className="overview-title">{activeDeck.label}</span>
          <span className="overview-subtitle">{slides.length} slides</span>
        </div>
        <button
          type="button"
          className="chrome-btn"
          style={{ width: 38, height: 38, background: 'rgba(255,255,255,0.08)' }}
          onClick={() => setOverviewOpen(false)}
          aria-label="Close overview"
          title="Close overview (Esc)"
        >
          <X size={20} />
        </button>
      </div>

      <div className="overview-grid">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            className={idx === slideIndex ? 'overview-tile is-active' : 'overview-tile'}
            onClick={() => goToSlide(idx)}
          >
            <ScaledSlideThumbnail>{slide.render()}</ScaledSlideThumbnail>
            <div className="overview-tile__meta">
              <span className="overview-tile__num">{String(idx + 1).padStart(2, '0')}</span>
              <span>{slide.title}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
