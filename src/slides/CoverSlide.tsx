import { formatCoverDateParts } from '../data/calculations';
import type { CoverDate } from '../data/schema';
import { HeroSlideFrame } from '../framework/SlideFrame';

interface CoverSlideProps {
  titleLines: string[];
  date: CoverDate | string;
  heroImage: string;
}

export function CoverSlide({ titleLines, date, heroImage }: CoverSlideProps) {
  const dateParts = formatCoverDateParts(date);

  return (
    <HeroSlideFrame
      backgroundSrc={heroImage}
      backgroundAlt="Forest cover backdrop"
      footer={
        <>
          {dateParts.prefix}
          {dateParts.sup && <sup>{dateParts.sup}</sup>}
          {dateParts.suffix}
        </>
      }
    >
      <h1 className="hero-title hero-title--cover">
        {titleLines.map((line, i) => (
          <span key={i} style={{ display: 'block' }}>
            {line}
          </span>
        ))}
      </h1>
    </HeroSlideFrame>
  );
}
