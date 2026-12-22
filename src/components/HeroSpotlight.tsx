import React from 'react';
import { Check, Info, Play, Plus } from 'lucide-react';
import { KIND_LABEL } from '../data/catalog';
import type { MediaItem } from '../types/media';
import { formatDuration } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';

interface HeroSpotlightProps {
  items: MediaItem[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onPlay: (item: MediaItem) => void;
  onInspect: (item: MediaItem) => void;
  isFavorite: boolean;
  onToggleFavorite: (itemId: string) => void;
  resumePosition?: number;
  eyebrow?: string;
}

export const HeroSpotlight: React.FC<HeroSpotlightProps> = ({
  items,
  activeIndex,
  onSelectIndex,
  onPlay,
  onInspect,
  isFavorite,
  onToggleFavorite,
  resumePosition,
}) => {
  const active = items[activeIndex] ?? items[0];
  if (!active) return null;

  const hasResume = typeof resumePosition === 'number' && resumePosition > 10;
  const stackItems = items.slice(0, 4);

  return (
    <section
      aria-label="精选推荐"
      className="group relative isolate flex min-h-[76vh] w-full flex-col justify-end overflow-hidden bg-[#050505] pb-14 pt-28 md:min-h-[84vh] md:pb-16"
    >
      {/* Full-bleed background frame with subtle Ken Burns drift */}
      <div key={active.id} className="mdn-bg-crossfade pointer-events-none absolute inset-0 -z-20">
        <ArtworkFrame
          item={active}
          variant="landscape"
          className="h-full w-full"
          animateKenBurns
          priority
        />
      </div>

      {/* Measured atmospheric scrim — keeps artwork vivid while guaranteeing text contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,6,8,0.78) 0%, rgba(6,6,8,0.42) 38%, rgba(6,6,8,0.06) 68%, rgba(6,6,8,0.38) 100%), linear-gradient(180deg, rgba(6,6,8,0.42) 0%, rgba(6,6,8,0.02) 30%, rgba(6,6,8,0.38) 70%, rgba(5,5,5,0.96) 98%, #050505 100%)',
        }}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-5 sm:px-8 md:flex-row md:items-center md:justify-between">
        {/* Clean cinema-poster focal block */}
        <div className="max-w-xl md:pt-16">
          <h1
            className="font-bold leading-[1.06] tracking-[0.04em] text-white"
            style={{
              fontFamily: 'var(--mdn-font-cinema)',
              fontSize: 'clamp(2.75rem, 5.4vw, 4.4rem)',
              textWrap: 'balance',
              textShadow: '0 8px 34px rgba(0,0,0,0.52)',
            }}
          >
            {active.title}
          </h1>

          {/* Quiet single-line unboxed metadata */}
          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-medium text-white/80">
            <span className="mdn-tabular">{active.year}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span>{KIND_LABEL[active.kind]}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span>{active.genre}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span className="mdn-tabular">{formatDuration(active.durationSec)}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span className="mdn-tabular font-semibold text-white">
              {active.rating.toFixed(1)}
            </span>
          </div>

          <p className="mt-4 line-clamp-2 max-w-[52ch] text-[14px] leading-[1.72] text-white/74 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            {active.synopsis}
          </p>

          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onPlay(active)}
              className="inline-flex h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-7 text-[14px] font-semibold text-[#111111] shadow-[0_8px_24px_rgba(0,0,0,0.34)] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>{hasResume ? '继续播放' : '播放'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(active.id)}
              aria-label={isFavorite ? '取消收藏' : '加入收藏'}
              aria-pressed={isFavorite}
              className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full backdrop-blur-md transition-all duration-150 active:scale-95 ${
                isFavorite
                  ? 'bg-white text-[#111111]'
                  : 'bg-white/[0.14] text-white hover:bg-white/[0.24]'
              }`}
            >
              {isFavorite ? (
                <Check className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Plus className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onInspect(active)}
              aria-label="详情与版本"
              title="详情与版本"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-white/[0.14] text-white backdrop-blur-md transition-all duration-150 hover:bg-white/[0.24] active:scale-95"
            >
              <Info className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right-side curved 3D tilted landscape thumbnail switcher */}
        {stackItems.length > 1 && (
          <div
            className="mdn-hero-stack relative z-10 hidden shrink-0 flex-col gap-3 md:flex md:self-center"
            role="tablist"
            aria-label="切换精选影片"
          >
            {stackItems.map((item, idx) => {
              const isActive = idx === activeIndex;
              const total = stackItems.length;
              const pos =
                idx === 0
                  ? 'top'
                  : idx === total - 1
                    ? 'bottom'
                    : idx < total / 2
                      ? 'mid-up'
                      : 'mid-down';
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`切换到 ${item.title}`}
                  data-active={isActive ? 'true' : 'false'}
                  data-pos={pos}
                  onClick={() => onSelectIndex(idx)}
                  className={`mdn-hero-thumb relative h-[84px] w-[150px] overflow-hidden rounded-[12px] bg-black/50 text-left lg:h-[94px] lg:w-[168px] xl:h-[104px] xl:w-[186px] ${
                    isActive
                      ? 'opacity-100'
                      : 'opacity-55 brightness-[0.8] shadow-[0_10px_22px_rgba(0,0,0,0.42)]'
                  }`}
                >
                  <ArtworkFrame item={item} variant="landscape" className="h-full w-full" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,0.78) 100%)',
                    }}
                  />
                  <span
                    className="pointer-events-none absolute inset-x-3 bottom-2 truncate text-[12.5px] font-semibold tracking-[0.02em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                    style={{ fontFamily: 'var(--mdn-font-cinema)' }}
                  >
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact mobile carousel indicators */}
      {stackItems.length > 1 && (
        <div
          className="mx-auto mt-6 flex w-full max-w-[1440px] items-center gap-2 px-5 sm:px-8 md:hidden"
          role="tablist"
          aria-label="切换精选影片"
        >
          {stackItems.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`切换到 ${item.title}`}
                onClick={() => onSelectIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-7 bg-white'
                    : 'w-1.5 bg-white/35 hover:bg-white/65'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};
