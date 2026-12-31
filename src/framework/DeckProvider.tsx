import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { FinancialReviewConfig } from '../data/schema';
import { checkLocalEditorAvailable } from '../editor/editorApi';
import { buildSlides, type SlideDefinition } from '../slides/buildSlides';

interface DeckContextValue {
  decks: FinancialReviewConfig[];
  activeDeck: FinancialReviewConfig;
  activeDeckId: string;
  slides: SlideDefinition[];
  slideIndex: number;
  totalSlides: number;
  isOverviewOpen: boolean;
  isEditorOpen: boolean;
  isFullscreen: boolean;
  isIdle: boolean;
  isDirty: boolean;
  localSaveEnabled: boolean;
  selectDeck: (deckId: string) => void;
  goToSlide: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;
  toggleOverview: () => void;
  setOverviewOpen: (open: boolean) => void;
  toggleEditor: () => void;
  setEditorOpen: (open: boolean) => void;
  toggleFullscreen: () => void;
  printDeck: () => void;
  updateActiveDeck: (updater: (prev: FinancialReviewConfig) => FinancialReviewConfig) => void;
  revertActiveDeck: () => void;
  markActiveDeckSaved: () => void;
  addNewDeck: (deck: FinancialReviewConfig) => void;
}

const DeckContext = createContext<DeckContextValue | null>(null);

function parseHash(decks: FinancialReviewConfig[]): { deckId: string; slideIndex: number } {
  const fallback = { deckId: decks[0].id, slideIndex: 0 };
  const raw = window.location.hash.replace(/^#/, '').trim();
  if (!raw) return fallback;
  const parts = raw.split('/');
  const maybeDeck = decks.find((d) => d.id === parts[0]);
  if (!maybeDeck) return fallback;
  const num = parts[1] ? Number.parseInt(parts[1], 10) : 1;
  const idx = Number.isFinite(num) && num >= 1 ? num - 1 : 0;
  return { deckId: maybeDeck.id, slideIndex: idx };
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

interface DeckProviderProps {
  decks: FinancialReviewConfig[];
  children: ReactNode;
}

function applyThemePreviewParam(decks: FinancialReviewConfig[]): FinancialReviewConfig[] {
  const param = new URLSearchParams(window.location.search).get('theme');
  if (param !== 'evergreen' && param !== 'ink-wash') return decks;
  return decks.map((d) => {
    if (!d.isExample) return d;
    if (param === 'ink-wash') {
      return {
        ...d,
        themePreset: 'ink-wash',
        cover: { ...d.cover, heroImage: '/assets/themes/ink-wash/hero-cover.png' },
        closing: { ...d.closing, heroImage: '/assets/themes/ink-wash/hero-closing.png' },
      };
    }
    return {
      ...d,
      themePreset: 'evergreen',
      cover: { ...d.cover, heroImage: '/assets/example/forest-hero.svg' },
      closing: { ...d.closing, heroImage: '/assets/example/forest-hero.svg' },
    };
  });
}

export function DeckProvider({ decks: initialDecks, children }: DeckProviderProps) {
  const [decksState, setDecksState] = useState<FinancialReviewConfig[]>(() =>
    applyThemePreviewParam(initialDecks.map((d) => deepClone(d)))
  );
  const snapshotsRef = useRef<Map<string, FinancialReviewConfig>>(
    new Map(initialDecks.map((d) => [d.id, deepClone(d)]))
  );
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(() => new Set());
  const [localSaveEnabled, setLocalSaveEnabled] = useState(false);

  const initial = useMemo(() => parseHash(initialDecks), [initialDecks]);
  const [activeDeckId, setActiveDeckId] = useState(initial.deckId);
  const [slideIndex, setSlideIndex] = useState(initial.slideIndex);
  const [isOverviewOpen, setOverviewOpen] = useState(
    () => new URLSearchParams(window.location.search).get('overview') === '1'
  );
  const [isEditorOpen, setEditorOpen] = useState(
    () => new URLSearchParams(window.location.search).get('edit') === '1'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isIdle, setIsIdle] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Probe local Vite dev persistence plugin once on mount
  useEffect(() => {
    let alive = true;
    checkLocalEditorAvailable().then((ok) => {
      if (alive) setLocalSaveEnabled(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const activeDeck = useMemo(
    () => decksState.find((d) => d.id === activeDeckId) ?? decksState[0],
    [decksState, activeDeckId]
  );

  const isDirty = dirtyIds.has(activeDeck.id);
  const slides = useMemo(() => buildSlides(activeDeck), [activeDeck]);
  const totalSlides = slides.length;
  const clampedIndex = Math.max(0, Math.min(slideIndex, Math.max(0, totalSlides - 1)));

  useEffect(() => {
    if (clampedIndex !== slideIndex) {
      setSlideIndex(clampedIndex);
    }
  }, [clampedIndex, slideIndex]);

  // Sync URL hash for deep links & refresh persistence
  useEffect(() => {
    const nextHash = `#${activeDeck.id}/${clampedIndex + 1}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activeDeck.id, clampedIndex]);

  // Apply theme preset & optional per-deck theme overrides to :root
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = activeDeck.themePreset ?? 'evergreen';
    const t = activeDeck.theme;
    const mapping: [string, string | undefined][] = [
      ['--slide-outer-bg', t?.outerBg],
      ['--slide-card-bg', t?.cardBg],
      ['--slide-card-bg-elevated', t?.cardBgElevated],
      ['--slide-heading', t?.heading],
      ['--slide-text', t?.text],
      ['--slide-muted', t?.muted],
      ['--slide-accent-line', t?.accentLine],
      ['--hero-title', t?.heroTitle],
      ['--hero-footer', t?.heroFooter],
    ];
    for (const [prop, value] of mapping) {
      if (value) root.style.setProperty(prop, value);
      else root.style.removeProperty(prop);
    }
    document.title = `${activeDeck.label} — Financial Review`;
  }, [activeDeck]);

  // Listen to browser hashchange
  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash(decksState);
      setActiveDeckId(parsed.deckId);
      setSlideIndex(parsed.slideIndex);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [decksState]);

  // Track fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Auto-dim chrome after pointer idle (never dims while editing)
  useEffect(() => {
    const wake = () => {
      setIsIdle(false);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => setIsIdle(true), 2800);
    };
    wake();
    window.addEventListener('mousemove', wake, { passive: true });
    window.addEventListener('mousedown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('mousedown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, []);

  const selectDeck = useCallback((deckId: string) => {
    setActiveDeckId(deckId);
    setSlideIndex(0);
    setOverviewOpen(false);
  }, []);

  const goToSlide = useCallback(
    (index: number) => {
      setSlideIndex(Math.max(0, Math.min(index, totalSlides - 1)));
      setOverviewOpen(false);
    },
    [totalSlides]
  );

  const nextSlide = useCallback(() => {
    setSlideIndex((prev) => Math.min(prev + 1, totalSlides - 1));
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    setSlideIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const toggleOverview = useCallback(() => {
    setOverviewOpen((prev) => !prev);
  }, []);

  const toggleEditor = useCallback(() => {
    setEditorOpen((prev) => !prev);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const printDeck = useCallback(() => {
    setOverviewOpen(false);
    setEditorOpen(false);
    window.setTimeout(() => window.print(), 80);
  }, []);

  const updateActiveDeck = useCallback(
    (updater: (prev: FinancialReviewConfig) => FinancialReviewConfig) => {
      setDecksState((prevList) =>
        prevList.map((d) => (d.id === activeDeckId ? updater(d) : d))
      );
      setDirtyIds((prev) => {
        if (prev.has(activeDeckId)) return prev;
        const next = new Set(prev);
        next.add(activeDeckId);
        return next;
      });
    },
    [activeDeckId]
  );

  const revertActiveDeck = useCallback(() => {
    const snap = snapshotsRef.current.get(activeDeckId);
    if (!snap) return;
    setDecksState((prevList) =>
      prevList.map((d) => (d.id === activeDeckId ? deepClone(snap) : d))
    );
    setDirtyIds((prev) => {
      const next = new Set(prev);
      next.delete(activeDeckId);
      return next;
    });
  }, [activeDeckId]);

  const markActiveDeckSaved = useCallback(() => {
    snapshotsRef.current.set(activeDeckId, deepClone(activeDeck));
    setDirtyIds((prev) => {
      const next = new Set(prev);
      next.delete(activeDeckId);
      return next;
    });
  }, [activeDeckId, activeDeck]);

  const addNewDeck = useCallback((deck: FinancialReviewConfig) => {
    const copy = deepClone(deck);
    snapshotsRef.current.set(copy.id, deepClone(copy));
    setDecksState((prevList) => {
      const filtered = prevList.filter((d) => d.id !== copy.id);
      return [copy, ...filtered].sort((a, b) => {
        if (a.isExample && !b.isExample) return 1;
        if (!a.isExample && b.isExample) return -1;
        return b.year - a.year || a.label.localeCompare(b.label);
      });
    });
    setDirtyIds((prev) => {
      const next = new Set(prev);
      next.add(copy.id);
      return next;
    });
    setActiveDeckId(copy.id);
    setSlideIndex(0);
    setOverviewOpen(false);
    setEditorOpen(true);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (isOverviewOpen) setOverviewOpen(false);
        else if (isEditorOpen) setEditorOpen(false);
        return;
      }

      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        toggleEditor();
        return;
      }

      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        toggleOverview();
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        printDeck();
        return;
      }

      if (isOverviewOpen) return;

      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prevSlide();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(totalSlides - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOverviewOpen,
    isEditorOpen,
    toggleOverview,
    toggleEditor,
    toggleFullscreen,
    printDeck,
    nextSlide,
    prevSlide,
    goToSlide,
    totalSlides,
  ]);

  // Touch swipe navigation
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (isOverviewOpen || isEditorOpen || e.touches.length !== 1) return;
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEnd = (e: TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || isOverviewOpen || isEditorOpen || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) nextSlide();
        else prevSlide();
      }
    };
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [isOverviewOpen, isEditorOpen, nextSlide, prevSlide]);

  const value: DeckContextValue = {
    decks: decksState,
    activeDeck,
    activeDeckId: activeDeck.id,
    slides,
    slideIndex: clampedIndex,
    totalSlides,
    isOverviewOpen,
    isEditorOpen,
    isFullscreen,
    isIdle,
    isDirty,
    localSaveEnabled,
    selectDeck,
    goToSlide,
    nextSlide,
    prevSlide,
    toggleOverview,
    setOverviewOpen,
    toggleEditor,
    setEditorOpen,
    toggleFullscreen,
    printDeck,
    updateActiveDeck,
    revertActiveDeck,
    markActiveDeckSaved,
    addNewDeck,
  };

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>;
}

export function useDeck(): DeckContextValue {
  const ctx = useContext(DeckContext);
  if (!ctx) throw new Error('useDeck must be used inside DeckProvider');
  return ctx;
}
