import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export const SLIDE_WIDTH = 1280;
export const SLIDE_HEIGHT = 720;

interface SlideStageProps {
  isFullscreen: boolean;
  children: ReactNode;
}

export function SlideStage({ isFullscreen, children }: SlideStageProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const update = () => {
      const style = window.getComputedStyle(el);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const availW = Math.max(100, el.clientWidth - padX);
      const availH = Math.max(100, el.clientHeight - padY);
      setScale(Math.min(availW / SLIDE_WIDTH, availH / SLIDE_HEIGHT));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreen]);

  return (
    <div
      ref={boxRef}
      className={isFullscreen ? 'slide-stage-box is-fullscreen' : 'slide-stage-box'}
    >
      <div
        className="slide-scale-anchor"
        style={{
          width: SLIDE_WIDTH * scale,
          height: SLIDE_HEIGHT * scale,
        }}
      >
        <div
          className="slide-canvas"
          style={{
            transform: `scale(${scale})`,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

interface ScaledSlideThumbnailProps {
  children: ReactNode;
}

export function ScaledSlideThumbnail({ children }: ScaledSlideThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setScale(el.clientWidth / SLIDE_WIDTH);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="overview-tile__frame">
      <div
        style={{
          width: SLIDE_WIDTH,
          height: SLIDE_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
}
