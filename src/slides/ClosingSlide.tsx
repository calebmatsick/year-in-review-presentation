import { HeroSlideFrame } from '../framework/SlideFrame';

interface ClosingSlideProps {
  messageLines: string[];
  footer: string;
  heroImage: string;
  layout?: 'bottom-footer' | 'centered-subtitle';
}

export function ClosingSlide({
  messageLines,
  footer,
  heroImage,
  layout = 'bottom-footer',
}: ClosingSlideProps) {
  return (
    <HeroSlideFrame
      backgroundSrc={heroImage}
      backgroundAlt="Closing backdrop"
      layout={layout}
      footer={footer}
    >
      <h2 className="hero-title hero-title--closing">
        {messageLines.map((line, i) => (
          <span key={i} style={{ display: 'block' }}>
            {line}
          </span>
        ))}
      </h2>
    </HeroSlideFrame>
  );
}
