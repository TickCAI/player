import React from 'react';
import { Disc3, Maximize2, Pause, Play, SkipForward, X } from 'lucide-react';
import type { MediaItem, MusicTrack, WatchProgress } from '../types/media';
import { formatTimecode, progressPercent } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';

type MiniPlayerIslandProps =
  | {
      mode: 'video';
      item: MediaItem;
      progress?: WatchProgress;
      isPlaying: boolean;
      onTogglePlay: () => void;
      onExpand: () => void;
      onDismiss: () => void;
    }
  | {
      mode: 'music';
      track: MusicTrack;
      linkedMedia?: MediaItem;
      positionSec: number;
      isPlaying: boolean;
      onTogglePlay: () => void;
      onExpand: () => void;
      onDismiss: () => void;
      onNext: () => void;
    };

export const MiniPlayerIsland: React.FC<MiniPlayerIslandProps> = (props) => {
  const isMusic = props.mode === 'music';
  const title = isMusic ? props.track.title : props.item.title;
  const subtitle = isMusic ? props.track.artist : undefined;
  const pos = isMusic ? props.positionSec : (props.progress?.positionSec ?? 0);
  const dur = isMusic
    ? props.track.durationSec
    : (props.progress?.durationSec ?? props.item.durationSec);
  const pct = progressPercent(pos, dur);
  const artworkItem = isMusic ? props.linkedMedia : props.item;

  return (
    <div
      className="mdn-glass-panel mdn-sheet-in fixed bottom-[84px] left-1/2 z-[120] flex w-[min(430px,calc(100vw-24px))] -translate-x-1/2 items-center gap-3 rounded-full p-2 pr-3 lg:bottom-5"
      role="region"
      aria-label={isMusic ? '灵动岛原声播放器' : '灵动岛迷你播放器'}
    >
      <button
        type="button"
        onClick={props.onExpand}
        className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-1 ring-white/20 ${
          isMusic && props.isPlaying ? 'animate-[spin_16s_linear_infinite]' : ''
        }`}
        aria-label={isMusic ? `前往原声厅：${title}` : `展开播放《${title}》`}
      >
        {artworkItem ? (
          <ArtworkFrame item={artworkItem} variant="poster" className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#18181b]">
            <Disc3 className="h-5 w-5 text-white/55" />
          </div>
        )}
      </button>

      <button type="button" onClick={props.onExpand} className="min-w-0 flex-1 text-left">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold text-white">{title}</p>
            {subtitle && (
              <p className="truncate text-[11px] text-white/50">{subtitle}</p>
            )}
          </div>
          <span className="mdn-tabular shrink-0 text-[11px] text-white/55">
            {formatTimecode(pos)}
          </span>
        </div>
        <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-[var(--mdn-gold)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={props.onTogglePlay}
          aria-label={props.isPlaying ? '暂停' : '继续播放'}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#1a1a1a] transition-transform hover:scale-105"
        >
          {props.isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          )}
        </button>

        {isMusic ? (
          <button
            type="button"
            onClick={props.onNext}
            aria-label="下一首"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/12 hover:text-white"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={props.onExpand}
            aria-label="回到全屏播放"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/12 hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={props.onDismiss}
          aria-label="关闭迷你播放器"
          className="flex h-7 w-7 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/12 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
