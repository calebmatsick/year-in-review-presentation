import type { BulletItem, SlidePhoto } from '../data/schema';
import { BulletList, CardSlideFrame, PhotoFrame } from '../framework/SlideFrame';

interface BulletsAndCollageSlideProps {
  title: string;
  bullets: BulletItem[];
  photos: [SlidePhoto, SlidePhoto];
}

export function BulletsAndCollageSlide({
  title,
  bullets,
  photos,
}: BulletsAndCollageSlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight>
      <div className="layout-collage">
        <div className="layout-collage__text">
          <h2 className="slide-heading slide-heading--xl">{title}</h2>
          <BulletList items={bullets} />
        </div>
        <div className="layout-collage__photos">
          <PhotoFrame photo={photos[0]} className="layout-collage__photo-top" />
          <PhotoFrame photo={photos[1]} className="layout-collage__photo-bottom" />
        </div>
      </div>
    </CardSlideFrame>
  );
}
