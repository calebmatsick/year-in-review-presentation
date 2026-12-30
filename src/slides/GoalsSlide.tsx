import type { GoalItem } from '../data/schema';
import { CardSlideFrame, PhotoFrame } from '../framework/SlideFrame';

interface GoalsSlideProps {
  titleLines: string[];
  items: GoalItem[];
}

export function GoalsSlide({ titleLines, items }: GoalsSlideProps) {
  return (
    <CardSlideFrame accentLeft accentRight>
      <div className="layout-goals">
        <div className="layout-goals__title">
          <h2 className="slide-heading slide-heading--xl">
            {titleLines.map((line, i) => (
              <span key={i} style={{ display: 'block' }}>
                {line}
              </span>
            ))}
          </h2>
        </div>

        <div className="layout-goals__list">
          {items.map((item, i) => (
            <div key={i} className="goal-row">
              <PhotoFrame photo={item.photo} className="goal-row__photo" />
              <div>
                <h3 className="goal-row__title">{item.title}</h3>
                <p className="goal-row__desc">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </CardSlideFrame>
  );
}
