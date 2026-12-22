import React from 'react';
import { Check, Heart, Play } from 'lucide-react';
import { KIND_LABEL } from '../data/catalog';
import type { MediaItem, WatchProgress } from '../types/media';
import { formatDuration, formatTimecode, progressPercent } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';

interface MediaCardProps {
  item: MediaItem;
  variant?: 'poster' | 'landscape';
  minimal?: boolean;
  progress?: WatchProgress;
  isFavorite: boolean;
  isWatched: boolean;
  onInspect: (item: MediaItem) => void;
  onPlay: (item: MediaItem, episodeId?: string) => void;
  onToggleFavorite: (itemId: string) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  variant = 'poster',
  minimal = false,
  progress,
  isFavorite,
  isWatched,
  onInspect,
  onPlay,
  onToggleFavorite,
}) => {
  const pct = progress ? progressPercent(progress.positionSec, progress.durationSec) : 0;
  const activeEpisode = progress?.episodeId
    ? item.episodes?.find((ep) => ep.id === progress.episodeId)
    : undefined;

  return (
    <article className="group flex flex-col">
      <div
        className={`relative overflow-hidden rounded-[var(--mdn-radius-xl)] bg-[#111113] transition-transform duration-300 ease-[var(--mdn-ease-ios)] group-hover:-translate-y-0.5 ${
          variant === 'landscape' ? 'aspect-[16/9]' : 'aspect-[3/4]'
        }`}
      >
        <button
          type="button"
          onClick={() => onInspect(item)}
          className="block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label={`查看《${item.title}》详情`}
        >
          <ArtworkFrame
            item={item}
            variant={variant}
            className="h-full w-full transition-transform duration-500 ease-[var(--mdn-ease-ios)] group-hover:scale-[1.035]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-250 group-hover:opacity-100"
          />
        </button>

        {/* Quiet favorite toggle — visible on hover or when favorited */}
        <button
          type="button"
          onClick={() => onToggleFavorite(item.id)}
          aria-label={isFavorite ? `取消收藏《${item.title}》` : `收藏《${item.title}》`}
          aria-pressed={isFavorite}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all duration-200 ${
            isFavorite
              ? 'bg-black/60 text-white'
              : 'bg-black/45 text-white/80 opacity-0 hover:bg-black/75 hover:text-white group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        {/* Clean monochrome quick play on hover */}
        <button
          type="button"
          onClick={() => onPlay(item, activeEpisode?.id)}
          aria-label={pct > 2 ? `继续播放《${item.title}》` : `播放《${item.title}》`}
          className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-white/95 text-[#111111] opacity-0 shadow-[0_6px_16px_rgba(0,0,0,0.42)] transition-all duration-200 hover:scale-105 active:scale-95 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
        >
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
        </button>

        {/* Hairline white progress bar */}
        {pct > 1 && (
          <div
            aria-label={`观看进度 ${Math.round(pct)}%`}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/20"
          >
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        {minimal && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/82 via-black/38 to-transparent px-3 pb-3 pt-8 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <p className="truncate font-[var(--mdn-font-display)] text-[13.5px] font-medium text-white">
              {item.title}
            </p>
          </div>
        )}
      </div>

      {/* Unboxed quiet metadata */}
      {!minimal && (
        <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onInspect(item)}
              className="block max-w-full truncate text-left font-[var(--mdn-font-display)] text-[14.5px] font-medium text-white/92 transition-colors hover:text-white"
            >
              {item.title}
            </button>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-white/48">
              {variant === 'landscape' && activeEpisode ? (
                <span className="truncate text-white/58">
                  第 {activeEpisode.number} 集 · {activeEpisode.title}
                </span>
              ) : (
                <>
                  <span>{KIND_LABEL[item.kind]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="mdn-tabular">{item.year}</span>
                  {item.episodes && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.episodes.length} 集</span>
                    </>
                  )}
                </>
              )}
            </p>
            {variant === 'landscape' && progress && pct > 1 && (
              <p className="mdn-tabular mt-0.5 text-[11px] text-white/38">
                {formatTimecode(progress.positionSec)} / {formatTimecode(progress.durationSec)}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 pt-0.5">
            {isWatched && (
              <Check className="h-3 w-3 text-white/55" aria-label="已观看" />
            )}
            <span className="mdn-tabular text-[12px] font-medium text-white/55">
              {item.rating.toFixed(1)}
            </span>
          </div>
        </div>
      )}
    </article>
  );
};

interface MediaListRowProps {
  item: MediaItem;
  progress?: WatchProgress;
  isFavorite: boolean;
  isWatched: boolean;
  onInspect: (item: MediaItem) => void;
  onPlay: (item: MediaItem, episodeId?: string) => void;
  onToggleFavorite: (itemId: string) => void;
}

export const MediaListRow: React.FC<MediaListRowProps> = ({
  item,
  progress,
  isFavorite,
  isWatched,
  onInspect,
  onPlay,
  onToggleFavorite,
}) => {
  const pct = progress ? progressPercent(progress.positionSec, progress.durationSec) : 0;

  return (
    <article className="group flex flex-col gap-4 border-b border-white/[0.06] py-4 transition-colors duration-200 hover:border-white/[0.14] sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => onInspect(item)}
        className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[var(--mdn-radius-md)] bg-[#111113] sm:w-44"
        aria-label={`查看《${item.title}》详情`}
      >
        <ArtworkFrame
          item={item}
          variant="landscape"
          className="h-full w-full transition-transform duration-500 ease-[var(--mdn-ease-ios)] group-hover:scale-[1.035]"
        />
        {pct > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/20">
            <div className="h-full bg-white" style={{ width: `${pct}%` }} />
          </div>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <button
            type="button"
            onClick={() => onInspect(item)}
            className="text-left font-[var(--mdn-font-display)] text-[16px] font-semibold text-white/94 transition-colors hover:text-white"
          >
            {item.title}
          </button>
          <span className="text-[12px] text-white/38">{item.originalTitle}</span>
        </div>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-white/48">
          <span>{KIND_LABEL[item.kind]}</span>
          <span aria-hidden="true">·</span>
          <span>{item.genre}</span>
          <span aria-hidden="true">·</span>
          <span className="mdn-tabular">{item.year}</span>
          <span aria-hidden="true">·</span>
          <span className="mdn-tabular">
            {item.episodes ? `共 ${item.episodes.length} 集` : formatDuration(item.durationSec)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{item.format}</span>
          <span aria-hidden="true">·</span>
          <span className="mdn-tabular font-medium text-white/80">
            {item.rating.toFixed(1)}
          </span>
          {isWatched && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-white/75">已看完</span>
            </>
          )}
        </p>

        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-white/60">
          {item.synopsis}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end lg:flex-row">
        <button
          type="button"
          onClick={() => onPlay(item, progress?.episodeId)}
          className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-[13px] font-semibold text-[#111111] transition-transform hover:scale-[1.02] active:scale-95"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>{pct > 2 ? '继续播放' : '播放'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(item.id)}
          aria-label={isFavorite ? `取消收藏《${item.title}》` : `收藏《${item.title}》`}
          aria-pressed={isFavorite}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
            isFavorite
              ? 'bg-white text-[#111111]'
              : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.16] hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
