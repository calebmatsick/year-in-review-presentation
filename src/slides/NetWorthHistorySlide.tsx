import { NetWorthAreaChart } from '../charts/NetWorthAreaChart';
import type { NetWorthPoint } from '../data/schema';
import { CardSlideFrame } from '../framework/SlideFrame';

interface NetWorthHistorySlideProps {
  title: string;
  accountLabel?: string;
  history: NetWorthPoint[];
  screenshotSrc?: string;
}

export function NetWorthHistorySlide({
  title,
  accountLabel,
  history,
  screenshotSrc,
}: NetWorthHistorySlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight variant="tight">
      <div className="layout-networth">
        <h2 className="slide-heading slide-heading--lg slide-heading--center">{title}</h2>
        <div className="layout-networth__panel">
          <NetWorthAreaChart
            accountLabel={accountLabel}
            history={history}
            screenshotSrc={screenshotSrc}
          />
        </div>
      </div>
    </CardSlideFrame>
  );
}
