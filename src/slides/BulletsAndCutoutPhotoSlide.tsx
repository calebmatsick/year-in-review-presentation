import type { BulletItem, SlidePhoto } from '../data/schema';
import { BulletList, CardSlideFrame, PhotoFrame } from '../framework/SlideFrame';

interface BulletsAndCutoutPhotoSlideProps {
  title: string;
  bullets: BulletItem[];
  photo: SlidePhoto;
}

export function BulletsAndCutoutPhotoSlide({
  title,
  bullets,
  photo,
}: BulletsAndCutoutPhotoSlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight={false} variant="flush-right">
      <div className="layout-cutout">
        <div className="layout-cutout__text">
          <h2 className="slide-heading slide-heading--xl">{title}</h2>
          <BulletList items={bullets} />
        </div>
        <div className="layout-cutout__media">
          <div className="layout-cutout__white-frame">
            <PhotoFrame photo={photo} className="layout-cutout__photo" />
          </div>
        </div>
      </div>
    </CardSlideFrame>
  );
}
