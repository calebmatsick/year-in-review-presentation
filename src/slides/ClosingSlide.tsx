import { HeroSlideFrame } from '../framework/SlideFrame';

interface ClosingSlideProps {
  messageLines: string[];
  footer: string;
  heroImage: string;
}

export function ClosingSlide({ messageLines, footer, heroImage }: ClosingSlideProps) {
  return (
    <HeroSlideFrame
      backgroundSrc={heroImage}
      backgroundAlt="Closing forest backdrop"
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
