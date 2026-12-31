import type { ReactNode } from 'react';
import type { FinancialReviewConfig } from '../data/schema';
import { AccountBreakdownSlide } from './AccountBreakdownSlide';
import { BulletsAndCollageSlide } from './BulletsAndCollageSlide';
import { BulletsAndCutoutPhotoSlide } from './BulletsAndCutoutPhotoSlide';
import { BulletsAndStackedPhotosSlide } from './BulletsAndStackedPhotosSlide';
import { ClosingSlide } from './ClosingSlide';
import { CoverSlide } from './CoverSlide';
import { FlowDiagramSlide } from './FlowDiagramSlide';
import { GoalsSlide } from './GoalsSlide';
import { NetWorthBreakdownSlide } from './NetWorthBreakdownSlide';
import { NetWorthHistorySlide } from './NetWorthHistorySlide';

export interface SlideDefinition {
  id: string;
  title: string;
  render: () => ReactNode;
}

export function buildSlides(config: FinancialReviewConfig): SlideDefinition[] {
  const heroLayout = config.themePreset === 'ink-wash' ? 'centered-subtitle' : 'bottom-footer';

  const slides: SlideDefinition[] = [
    {
      id: 'cover',
      title: 'Cover',
      render: () => (
        <CoverSlide
          titleLines={config.cover.titleLines}
          date={config.cover.date}
          heroImage={config.cover.heroImage}
          layout={heroLayout}
        />
      ),
    },
    {
      id: 'year-in-review',
      title: config.yearInReview.title,
      render: () => (
        <BulletsAndStackedPhotosSlide
          title={config.yearInReview.title}
          bullets={config.yearInReview.bullets}
          photos={config.yearInReview.photos}
        />
      ),
    },
    {
      id: 'tailwinds',
      title: config.tailwinds.title,
      render: () => (
        <BulletsAndCutoutPhotoSlide
          title={config.tailwinds.title}
          bullets={config.tailwinds.bullets}
          photo={config.tailwinds.photo}
        />
      ),
    },
  ];

  // Dynamically generate one slide per configured flow scenario (Combined, Single Income, etc.)
  config.flowDiagrams.forEach((scenario, idx) => {
    slides.push({
      id: scenario.id ?? `flow-${idx + 1}`,
      title: scenario.titleLines.join(' '),
      render: () => <FlowDiagramSlide scenario={scenario} />,
    });
  });

  slides.push(
    {
      id: 'net-worth',
      title: config.netWorth.title,
      render: () => (
        <NetWorthHistorySlide
          title={config.netWorth.title}
          accountLabel={config.netWorth.accountLabel}
          history={config.netWorth.history}
          screenshotSrc={config.netWorth.screenshotSrc}
        />
      ),
    },
    {
      id: 'net-worth-breakdown',
      title: config.netWorthBreakdown.title,
      render: () => (
        <NetWorthBreakdownSlide
          title={config.netWorthBreakdown.title}
          photo={config.netWorthBreakdown.photo}
          accounts={config.accountBreakdown.accounts}
          categories={config.netWorthBreakdown.categories}
        />
      ),
    },
    {
      id: 'account-breakdown',
      title: config.accountBreakdown.title,
      render: () => (
        <AccountBreakdownSlide
          title={config.accountBreakdown.title}
          accounts={config.accountBreakdown.accounts}
          yAxisMax={config.accountBreakdown.yAxisMax}
          yAxisStep={config.accountBreakdown.yAxisStep}
        />
      ),
    },
    {
      id: 'goals',
      title: config.goals.titleLines.join(' '),
      render: () => (
        <GoalsSlide titleLines={config.goals.titleLines} items={config.goals.items} />
      ),
    },
    {
      id: 'headwinds',
      title: config.headwinds.title,
      render: () => (
        <BulletsAndCollageSlide
          title={config.headwinds.title}
          bullets={config.headwinds.bullets}
          photos={config.headwinds.photos}
        />
      ),
    },
    {
      id: 'closing',
      title: 'Closing',
      render: () => (
        <ClosingSlide
          messageLines={config.closing.messageLines}
          footer={config.closing.footer}
          heroImage={config.closing.heroImage}
          layout={heroLayout}
        />
      ),
    },
    {
      id: 'dinner-activity',
      title: config.dinnerActivity.title,
      render: () => (
        <BulletsAndStackedPhotosSlide
          title={config.dinnerActivity.title}
          bullets={config.dinnerActivity.bullets}
          photos={config.dinnerActivity.photos}
          spacious
        />
      ),
    }
  );

  return slides;
}
