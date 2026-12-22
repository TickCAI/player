import React, { useEffect, useState } from 'react';
import { CalendarHeart, Play, X } from 'lucide-react';
import type { MediaItem, TrackingEntry } from '../types/media';
import { progressPercent } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';

const WEEK_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

interface TrackingModalProps {
  items: MediaItem[];
  trackingMap: Record<string, TrackingEntry>;
  onClose: () => void;
  onInspect: (item: MediaItem) => void;
  onPlay: (item: MediaItem, episodeId?: string) => void;
  onUpdateTracking: (itemId: string, currentEpisode: number, totalEpisodes: number) => void;
}

export const TrackingModal: React.FC<TrackingModalProps> = ({
  items,
  trackingMap,
  onClose,
  onInspect,
  onPlay,
  onUpdateTracking,
}) => {
  const [filter, setFilter] = useState<'all' | 'airing'>('all');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const series = items.filter((m) => m.episodes && m.episodes.length > 0);
  const shown = filter === 'airing' ? series.filter((s) => typeof s.airDay === 'number') : series;

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="追剧日历"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-glass-panel mdn-sheet-in flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--mdn-gold-soft)] text-[var(--mdn-gold-light)]">
              <CalendarHeart className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-[var(--mdn-font-display)] text-[20px] font-bold text-white">
                追剧排期与进度
              </h2>
              <p className="text-[12.5px] text-white/55">
                同步 Emby / Jellyfin / Plex 剧集更新与观看标记
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="mdn-glass inline-flex rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                  filter === 'all' ? 'bg-white/95 text-[#111]' : 'text-white/70'
                }`}
              >
                全部
              </button>
              <button
                type="button"
                onClick={() => setFilter('airing')}
                className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                  filter === 'airing' ? 'bg-white/95 text-[#111]' : 'text-white/70'
                }`}
              >
                连载中
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭追剧日历"
              className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mdn-no-scrollbar overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {shown.map((show) => {
              const total = show.episodes?.length ?? 1;
              const cur =
                trackingMap[show.id]?.currentEpisode ??
                (show.episodes?.filter((e) => e.watched).length || 0);
              const pct = progressPercent(cur, total);
              const nextEp = show.episodes?.[Math.min(cur, total - 1)];

              return (
                <div
                  key={show.id}
                  className="flex gap-4 rounded-[20px] border border-white/10 bg-white/[0.05] p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspect(show);
                    }}
                    className="h-[116px] w-[82px] shrink-0 overflow-hidden rounded-[12px]"
                  >
                    <ArtworkFrame item={show} variant="poster" className="h-full w-full" />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspect(show);
                          }}
                          className="truncate font-[var(--mdn-font-display)] text-[16px] font-semibold text-white hover:text-[var(--mdn-gold-light)]"
                        >
                          {show.title}
                        </button>
                        {typeof show.airDay === 'number' && (
                          <span className="shrink-0 text-[11.5px] font-medium text-[var(--mdn-gold-light)]">
                            {WEEK_DAYS[show.airDay]} {show.airTime}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[12.5px] text-white/60">
                        {show.nextEpisodeLabel ?? show.episodes?.[0]?.title}
                      </p>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div>
                        <div className="mb-1 flex justify-between text-[11.5px] text-white/50">
                          <span className="mdn-tabular">
                            已看 {cur} / {total} 集
                          </span>
                          <span className="mdn-tabular">{Math.round(pct)}%</span>
                        </div>
                        <div className="h-[3.5px] overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full bg-[var(--mdn-gold)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onPlay(show, nextEp?.id);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-[12px] font-semibold text-[#111]"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>播第 {nextEp?.number ?? 1} 集</span>
                        </button>
                        <button
                          type="button"
                          disabled={cur >= total}
                          onClick={() => onUpdateTracking(show.id, Math.min(total, cur + 1), total)}
                          className="mdn-glass-btn h-8 rounded-full px-3 text-[12px] disabled:opacity-40"
                        >
                          +1 已看
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
