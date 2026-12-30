import { AccountBarChart } from '../charts/AccountBarChart';
import type { AccountItem } from '../data/schema';
import { CardSlideFrame } from '../framework/SlideFrame';

interface AccountBreakdownSlideProps {
  title: string;
  accounts: AccountItem[];
  yAxisMax?: number;
  yAxisStep?: number;
}

export function AccountBreakdownSlide({
  title,
  accounts,
  yAxisMax,
  yAxisStep,
}: AccountBreakdownSlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight variant="tight">
      <div className="layout-accounts">
        <h2 className="slide-heading slide-heading--lg slide-heading--center">{title}</h2>
        <div className="layout-accounts__chart">
          <AccountBarChart accounts={accounts} yAxisMax={yAxisMax} yAxisStep={yAxisStep} />
        </div>
      </div>
    </CardSlideFrame>
  );
}
