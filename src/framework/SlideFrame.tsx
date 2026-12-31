import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { BulletItem, SlidePhoto } from '../data/schema';
import { ImageOff } from 'lucide-react';

interface HeroSlideFrameProps {
  backgroundSrc: string;
  backgroundAlt?: string;
  footer: ReactNode;
  layout?: 'bottom-footer' | 'centered-subtitle';
  children: ReactNode;
}

export function HeroSlideFrame({
  backgroundSrc,
  backgroundAlt = '',
  footer,
  layout = 'bottom-footer',
  children,
}: HeroSlideFrameProps) {
  return (
    <section className={`hero-frame hero-frame--${layout}`}>
      <img className="hero-frame__bg" src={backgroundSrc} alt={backgroundAlt} />
      <div className="hero-frame__scrim" aria-hidden="true" />
      <div className="hero-frame__content">
        {children}
        {layout === 'centered-subtitle' && (
          <div className="hero-frame__subtitle">{footer}</div>
        )}
      </div>
      {layout === 'bottom-footer' && (
        <div className="hero-frame__footer">
          <span className="hero-frame__line hero-frame__line--left" aria-hidden="true" />
          <div className="hero-frame__footer-label">{footer}</div>
          <span className="hero-frame__line hero-frame__line--right" aria-hidden="true" />
        </div>
      )}
    </section>
  );
}

interface CardSlideFrameProps {
  accentLeft?: boolean;
  accentRight?: boolean;
  variant?: 'default' | 'tight' | 'flush-right';
  children: ReactNode;
}

export function CardSlideFrame({
  accentLeft = true,
  accentRight = true,
  variant = 'default',
  children,
}: CardSlideFrameProps) {
  const innerClass =
    variant === 'tight'
      ? 'card-frame__inner card-frame__inner--tight'
      : variant === 'flush-right'
        ? 'card-frame__inner card-frame__inner--flush-right'
        : 'card-frame__inner';

  return (
    <section className="card-frame">
      <div className={innerClass}>
        {children}
        {accentLeft && <span className="card-accent card-accent--left" aria-hidden="true" />}
        {accentRight && <span className="card-accent card-accent--right" aria-hidden="true" />}
      </div>
    </section>
  );
}

interface BulletListProps {
  items: BulletItem[];
  spacious?: boolean;
}

export function BulletList({ items, spacious = false }: BulletListProps) {
  return (
    <ul className={spacious ? 'slide-bullets slide-bullets--spacious' : 'slide-bullets'}>
      {items.map((item, idx) => {
        if (typeof item === 'string') {
          return <li key={idx}>{item}</li>;
        }
        return (
          <li key={idx}>
            {item.text}
            {item.children && item.children.length > 0 && (
              <ul className="slide-sub-bullets">
                {item.children.map((child, cIdx) => (
                  <li key={cIdx}>{child}</li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface PhotoFrameProps {
  photo: SlidePhoto;
  className?: string;
  style?: CSSProperties;
}

export function PhotoFrame({ photo, className = '', style }: PhotoFrameProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo.src]);

  return (
    <div className={`photo-frame ${className}`} style={style}>
      {!failed && photo.src ? (
        <img
          className="photo-frame__img"
          src={photo.src}
          alt={photo.alt}
          style={{ objectPosition: photo.objectPosition ?? 'center' }}
          onError={() => setFailed(true)}
          draggable={false}
        />
      ) : (
        <div className="photo-frame__fallback">
          <ImageOff size={28} strokeWidth={1.6} />
          <span>{photo.alt || 'Photo placeholder'}</span>
        </div>
      )}
    </div>
  );
}
