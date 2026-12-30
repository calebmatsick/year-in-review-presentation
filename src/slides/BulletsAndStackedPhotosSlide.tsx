import type { BulletItem, SlidePhoto } from '../data/schema';
import { BulletList, CardSlideFrame, PhotoFrame } from '../framework/SlideFrame';

interface BulletsAndStackedPhotosSlideProps {
  title: string;
  bullets: BulletItem[];
  photos: [SlidePhoto, SlidePhoto];
  spacious?: boolean;
}

export function BulletsAndStackedPhotosSlide({
  title,
  bullets,
  photos,
  spacious = false,
}: BulletsAndStackedPhotosSlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight>
      <div className="layout-bullets-stacked">
        <div className="layout-bullets-stacked__text">
          <h2 className="slide-heading slide-heading--xl">{title}</h2>
          <BulletList items={bullets} spacious={spacious} />
        </div>
        <div className="layout-bullets-stacked__photos">
          <PhotoFrame photo={photos[0]} className="layout-bullets-stacked__photo" />
          <PhotoFrame photo={photos[1]} className="layout-bullets-stacked__photo" />
        </div>
      </div>
    </CardSlideFrame>
  );
}
