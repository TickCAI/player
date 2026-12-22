import React, { useEffect } from 'react';
import { Play, X } from 'lucide-react';
import type { CuratedCollection, MediaItem, WatchProgress } from '../types/media';
import { MediaCard } from './MediaCard';

interface CollectionModalProps {
  collection: CuratedCollection;
  items: MediaItem[];
  progressMap: Record<string, WatchProgress>;
  favorites: Set<string>;
  watched: Set<string>;
  onClose: () => void;
  onInspect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleFavorite: (itemId: string) => void;
}

export const CollectionModal: React.FC<CollectionModalProps> = ({
  collection,
  items,
  progressMap,
  favorites,
  watched,
  onClose,
  onInspect,
  onPlay,
  onToggleFavorite,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const members = collection.itemIds
    .map((id) => items.find((m) => m.id === id))
    .filter((x): x is MediaItem => Boolean(x));

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={collection.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="mdn-glass-panel mdn-sheet-in flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[26px]"
        style={{
          backgroundImage: `radial-gradient(ellipse 70% 45% at 20% 0%, ${collection.accent}, transparent 65%)`,
        }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-6 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium tracking-[0.06em] text-[var(--mdn-gold-light)]">
              专题合集 · {collection.subtitle}
            </p>
            <h2 className="mt-1.5 font-[var(--mdn-font-display)] text-[28px] font-bold text-white">
              {collection.title}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-white/68">
              {collection.description}
            </p>
            {members[0] && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPlay(members[0]);
                }}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-white/95 px-5 text-[13.5px] font-semibold text-[#111] transition-transform hover:scale-105"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>顺序播放全部 ({members.length})</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭合集"
            className="mdn-glass-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mdn-no-scrollbar overflow-y-auto p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {members.map((item) => (
              <MediaCard
                key={item.id}
                item={item}
                variant="poster"
                progress={progressMap[item.id]}
                isFavorite={favorites.has(item.id)}
                isWatched={watched.has(item.id)}
                onInspect={(m) => {
                  onClose();
                  onInspect(m);
                }}
                onPlay={(m) => {
                  onClose();
                  onPlay(m);
                }}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
