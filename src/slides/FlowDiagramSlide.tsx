import { SankeyChart } from '../charts/SankeyChart';
import type { FlowScenarioConfig } from '../data/schema';
import { CardSlideFrame } from '../framework/SlideFrame';

interface FlowDiagramSlideProps {
  scenario: FlowScenarioConfig;
}

export function FlowDiagramSlide({ scenario }: FlowDiagramSlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight variant="tight">
      <div className="layout-flow">
        <div className="layout-flow__title">
          <h2 className="slide-heading slide-heading--md">
            {scenario.titleLines.map((line, idx) => (
              <span
                key={idx}
                style={{
                  display: 'block',
                  fontSize: line.startsWith('(') ? 31 : undefined,
                  marginTop: line.startsWith('(') ? 6 : undefined,
                  opacity: line.startsWith('(') ? 0.92 : 1,
                }}
              >
                {line}
              </span>
            ))}
          </h2>
        </div>
        <div className="layout-flow__chart">
          <SankeyChart scenario={scenario} />
        </div>
      </div>
    </CardSlideFrame>
  );
}
