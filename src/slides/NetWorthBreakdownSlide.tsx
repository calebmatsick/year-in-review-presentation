import { DonutChart } from '../charts/DonutChart';
import type { AccountItem, NetWorthCategoryConfig, SlidePhoto } from '../data/schema';
import { CardSlideFrame, PhotoFrame } from '../framework/SlideFrame';

interface NetWorthBreakdownSlideProps {
  title: string;
  photo: SlidePhoto;
  accounts: AccountItem[];
  categories: NetWorthCategoryConfig[];
}

export function NetWorthBreakdownSlide({
  title,
  photo,
  accounts,
  categories,
}: NetWorthBreakdownSlideProps) {
  return (
    <CardSlideFrame accentLeft={false} accentRight variant="tight">
      <div className="layout-nw-breakdown">
        <PhotoFrame photo={photo} className="layout-nw-breakdown__photo" />
        <div className="layout-nw-breakdown__right">
          <h2 className="slide-heading slide-heading--lg slide-heading--center">{title}</h2>
          <DonutChart accounts={accounts} categories={categories} />
        </div>
      </div>
    </CardSlideFrame>
  );
}
