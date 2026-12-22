import React, { useState } from 'react';
import type { MediaItem } from '../types/media';

interface ArtworkFrameProps {
  item: MediaItem;
  variant: 'poster' | 'landscape';
  className?: string;
  animateKenBurns?: boolean;
  priority?: boolean;
}

export const ArtworkFrame: React.FC<ArtworkFrameProps> = ({
  item,
  variant,
  className = '',
  animateKenBurns = false,
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);
  const src =
    variant === 'landscape'
      ? item.heroImage || item.posterImage
      : item.posterImage || item.heroImage;
  const showImage = Boolean(src) && !failed;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#101012] ${className}`}>
        <img
          src={src}
          alt={item.title}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover object-center ${animateKenBurns ? 'mdn-ken-burns' : ''}`}
        />
      </div>
    );
  }

  // Minimal editorial typographic fallback (only shown if image fails to load)
  return (
    <div
      className={`relative flex flex-col justify-end overflow-hidden p-5 ${className}`}
      style={{ background: item.accentGradient }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
      />
      <div className="relative z-10">
        <p className="text-[11px] tracking-[0.04em] text-white/55">{item.year}</p>
        <p
          className="mt-1 text-[17px] font-semibold leading-snug text-white/95"
          style={{ fontFamily: 'var(--mdn-font-cinema)' }}
        >
          {item.title}
        </p>
      </div>
    </div>
  );
};
