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
import { buildSlides, type SlideDefinition } from '../slides/buildSlides';

interface DeckContextValue {
  decks: FinancialReviewConfig[];
  activeDeck: FinancialReviewConfig;
  activeDeckId: string;
  slides: SlideDefinition[];
  slideIndex: number;
  totalSlides: number;
  isOverviewOpen: boolean;
  isFullscreen: boolean;
  isIdle: boolean;
  selectDeck: (deckId: string) => void;
  goToSlide: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;
  toggleOverview: () => void;
  setOverviewOpen: (open: boolean) => void;
  toggleFullscreen: () => void;
  printDeck: () => void;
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

interface DeckProviderProps {
  decks: FinancialReviewConfig[];
  children: ReactNode;
}

export function DeckProvider({ decks, children }: DeckProviderProps) {
  const initial = useMemo(() => parseHash(decks), [decks]);
  const [activeDeckId, setActiveDeckId] = useState(initial.deckId);
  const [slideIndex, setSlideIndex] = useState(initial.slideIndex);
  const [isOverviewOpen, setOverviewOpen] = useState(
    () => new URLSearchParams(window.location.search).get('overview') === '1'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isIdle, setIsIdle] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) ?? decks[0],
    [decks, activeDeckId]
  );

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

  // Apply optional per-deck theme overrides to :root
  useEffect(() => {
    const root = document.documentElement;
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
      const parsed = parseHash(decks);
      setActiveDeckId(parsed.deckId);
      setSlideIndex(parsed.slideIndex);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [decks]);

  // Track fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Auto-dim chrome after pointer idle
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

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const printDeck = useCallback(() => {
    setOverviewOpen(false);
    window.setTimeout(() => window.print(), 60);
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
  }, [isOverviewOpen, toggleOverview, toggleFullscreen, printDeck, nextSlide, prevSlide, goToSlide, totalSlides]);

  // Touch swipe navigation
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (isOverviewOpen || e.touches.length !== 1) return;
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEnd = (e: TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || isOverviewOpen || e.changedTouches.length !== 1) return;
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
  }, [isOverviewOpen, nextSlide, prevSlide]);

  const value: DeckContextValue = {
    decks,
    activeDeck,
    activeDeckId: activeDeck.id,
    slides,
    slideIndex: clampedIndex,
    totalSlides,
    isOverviewOpen,
    isFullscreen,
    isIdle,
    selectDeck,
    goToSlide,
    nextSlide,
    prevSlide,
    toggleOverview,
    setOverviewOpen,
    toggleFullscreen,
    printDeck,
  };

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>;
}

export function useDeck(): DeckContextValue {
  const ctx = useContext(DeckContext);
  if (!ctx) throw new Error('useDeck must be used inside DeckProvider');
  return ctx;
}
