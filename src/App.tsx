import { EditorDrawer } from './editor/EditorDrawer';
import { DeckChrome, OverviewGrid } from './framework/DeckChrome';
import { DeckProvider, useDeck } from './framework/DeckProvider';
import { SlideStage } from './framework/SlideStage';
import { getDecks } from './data/registry';

function PresentationShell() {
  const { slides, slideIndex, isFullscreen } = useDeck();
  const activeSlide = slides[slideIndex];

  return (
    <>
      <div className="ed-shell-split">
        <div className="ed-shell-stage">
          <main className="deck-viewport">
            <SlideStage isFullscreen={isFullscreen}>{activeSlide?.render()}</SlideStage>
          </main>
        </div>
        <EditorDrawer />
      </div>

      <DeckChrome />
      <OverviewGrid />

      {/* Full-resolution stacked deck rendered exclusively during Print / PDF Export */}
      <div className="print-deck" aria-hidden="true">
        {slides.map((slide) => (
          <div key={slide.id} className="print-slide">
            {slide.render()}
          </div>
        ))}
      </div>
    </>
  );
}

export function App() {
  const decks = getDecks();
  return (
    <DeckProvider decks={decks}>
      <PresentationShell />
    </DeckProvider>
  );
}

export default App;
