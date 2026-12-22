import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Search, X } from 'lucide-react';
import { KIND_LABEL } from '../data/catalog';
import type { MediaItem } from '../types/media';
import { ArtworkFrame } from './ArtworkFrame';
import { LucianEmptySearch } from './lucian/LucianEmptySearch';

interface SearchOverlayProps {
  items: MediaItem[];
  onClose: () => void;
  onInspect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  items,
  onClose,
  onInspect,
  onPlay,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 6);
    return items.filter((item) => {
      const haystack = [
        item.title,
        item.originalTitle,
        item.director,
        item.genre,
        item.region,
        ...item.cast,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query]);

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-start justify-center bg-black/78 px-4 pt-16 backdrop-blur-md sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="搜索片库"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-glass-panel mdn-sheet-in w-full max-w-2xl overflow-hidden rounded-[var(--mdn-radius-2xl)]">
        <div className="flex items-center gap-3 border-b border-[var(--mdn-border-1)] px-5 py-4">
          <Search className="h-4.5 w-4.5 shrink-0 text-[var(--mdn-gold-light)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索片名、导演、主演、类型或地区…"
            className="w-full bg-transparent text-[15.5px] text-[var(--mdn-text)] placeholder:text-[var(--mdn-text-faint)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清空关键词"
              className="text-[12.5px] text-[var(--mdn-text-mute)] transition-colors hover:text-white"
            >
              清空
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--mdn-text-sub)] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mdn-no-scrollbar max-h-[60vh] overflow-y-auto p-3">
          <p className="px-2.5 pb-2 pt-1 text-[12px] text-[var(--mdn-text-faint)]">
            {query.trim() ? `找到 ${results.length} 部作品` : '热门推荐'}
          </p>

          {results.length === 0 ? (
            <LucianEmptySearch
              title={`没有找到与「${query}」匹配的影片`}
              subtitle="试试切换下面的热门关键词或清空检索条件"
              suggestions={[
                {
                  key: 'scifi',
                  filterLabel: '试试「科幻」',
                  resultCount: items.filter((m) => m.genre.includes('科幻')).length,
                  onRemove: () => setQuery('科幻'),
                },
                {
                  key: 'doc',
                  filterLabel: '试试「纪录」',
                  resultCount: items.filter((m) => m.kind === 'documentary').length,
                  onRemove: () => setQuery('纪录'),
                },
                {
                  key: '4k',
                  filterLabel: '试试「4K」',
                  resultCount: items.filter((m) => m.format.includes('4K')).length,
                  onRemove: () => setQuery('4K'),
                },
              ]}
              onResetAll={() => setQuery('')}
              resetLabel="清空关键词"
            />
          ) : (
            <ul className="space-y-1">
              {results.map((item) => (
                <li
                  key={item.id}
                  className="group flex items-center gap-3.5 rounded-[var(--mdn-radius-md)] p-2 transition-colors hover:bg-white/[0.06]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspect(item);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                  >
                    <div className="aspect-[16/10] w-20 shrink-0 overflow-hidden rounded-[var(--mdn-radius-sm)]">
                      <ArtworkFrame item={item} variant="landscape" className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-[var(--mdn-font-display)] text-[15px] font-semibold text-[var(--mdn-text)] group-hover:text-[var(--mdn-gold-light)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] text-[var(--mdn-text-mute)]">
                        {KIND_LABEL[item.kind]} · {item.genre} · {item.year} ·{' '}
                        <span className="mdn-tabular text-[var(--mdn-gold-light)]">
                          {item.rating.toFixed(1)}
                        </span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPlay(item);
                    }}
                    aria-label={`播放《${item.title}》`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--mdn-gold)]/90 text-[#111111] transition-transform hover:scale-105 hover:bg-[var(--mdn-gold-light)]"
                  >
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
