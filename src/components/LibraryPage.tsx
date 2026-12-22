import React, { useMemo, useState } from 'react';
import { Columns3, LayoutGrid, List, RectangleHorizontal, RectangleVertical, Sparkles } from 'lucide-react';
import { CURATED_COLLECTIONS, KIND_LABEL } from '../data/catalog';
import { PROTOCOL_META } from '../data/sources';
import type {
  CuratedCollection,
  MediaItem,
  MediaSource,
  PosterOrientation,
  SortKey,
  WatchProgress,
} from '../types/media';
import { ArtworkFrame } from './ArtworkFrame';
import { MediaCard, MediaListRow } from './MediaCard';
import { LucianGlowGrid } from './lucian/LucianGlowGrid';
import { LucianEmptySearch, type LucianFilterSuggestion } from './lucian/LucianEmptySearch';
import { LucianTabs, type LucianTabOption } from './lucian/LucianTabs';

interface LibraryPageProps {
  items: MediaItem[];
  sources: MediaSource[];
  activeSourceId?: string;
  progressMap: Record<string, WatchProgress>;
  favorites: Set<string>;
  watched: Set<string>;
  orientation: PosterOrientation;
  onChangeOrientation: (o: PosterOrientation) => void;
  portraitCols: 4 | 5 | 6;
  landscapeCols: 3 | 4 | 5;
  minimalPoster?: boolean;
  onCycleCols: () => void;
  onPlay: (item: MediaItem, episodeId?: string) => void;
  onInspect: (item: MediaItem) => void;
  onToggleFavorite: (itemId: string) => void;
  onSelectCollection: (col: CuratedCollection) => void;
}

type CategoryKey = 'all' | 'movie' | 'series' | 'documentary' | 'animation' | 'hdr4k';
type LibraryView = 'grid' | 'collections' | 'list';

const CATEGORY_TABS: ReadonlyArray<LucianTabOption<CategoryKey>> = [
  { id: 'all', label: '全部' },
  { id: 'movie', label: '电影' },
  { id: 'series', label: '剧集' },
  { id: 'documentary', label: '纪录片' },
  { id: 'animation', label: '动画' },
  { id: 'hdr4k', label: '4K HDR' },
];

export const LibraryPage: React.FC<LibraryPageProps> = ({
  items,
  sources,
  activeSourceId,
  progressMap,
  favorites,
  watched,
  orientation,
  onChangeOrientation,
  portraitCols,
  landscapeCols,
  minimalPoster = false,
  onCycleCols,
  onPlay,
  onInspect,
  onToggleFavorite,
  onSelectCollection,
}) => {
  const [category, setCategory] = useState<CategoryKey>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('added');
  const [view, setView] = useState<LibraryView>('grid');

  const counts = useMemo(() => {
    return {
      movie: items.filter((m) => m.kind === 'movie').length,
      series: items.filter((m) => m.kind === 'series').length,
      documentary: items.filter((m) => m.kind === 'documentary').length,
      hdr4k: items.filter((m) => m.format.includes('4K')).length,
    };
  }, [items]);

  const immersiveCards: Array<{
    key: CategoryKey;
    title: string;
    subtitle: string;
    countLabel: string;
    sampleItem: MediaItem | undefined;
  }> = [
    {
      key: 'movie',
      title: '电影',
      subtitle: '院线与典藏长片',
      countLabel: `${counts.movie} 部影片`,
      sampleItem: items.find((m) => m.id === 'orbital-horizon'),
    },
    {
      key: 'series',
      title: '剧集',
      subtitle: '连载与迷你剧',
      countLabel: `${counts.series} 部剧集`,
      sampleItem: items.find((m) => m.id === 'rain-after-dusk'),
    },
    {
      key: 'documentary',
      title: '纪录片',
      subtitle: '自然、声学与人文',
      countLabel: `${counts.documentary} 部作品`,
      sampleItem: items.find((m) => m.id === 'deep-current'),
    },
    {
      key: 'hdr4k',
      title: '4K HDR',
      subtitle: '杜比视界与高码原盘',
      countLabel: `${counts.hdr4k} 部内容`,
      sampleItem: items.find((m) => m.id === 'alpine-observatory'),
    },
  ];

  const filtered = useMemo(() => {
    return items
      .filter((m) => {
        if (category === 'hdr4k') return m.format.includes('4K');
        if (category === 'all') return true;
        return m.kind === category;
      })
      .filter((m) => sourceFilter === 'all' || m.sourceIds.includes(sourceFilter))
      .sort((a, b) => {
        if (sortKey === 'rating') return b.rating - a.rating;
        if (sortKey === 'year') return b.year - a.year || b.rating - a.rating;
        if (sortKey === 'added') return b.addedAt.localeCompare(a.addedAt);
        return a.title.localeCompare(b.title, 'zh-CN');
      });
  }, [items, category, sourceFilter, sortKey]);

  const gridClass =
    orientation === 'landscape'
      ? landscapeCols === 3
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : landscapeCols === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'
      : portraitCols === 4
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        : portraitCols === 5
          ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
          : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6';

  const currentCols = orientation === 'landscape' ? landscapeCols : portraitCols;

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-5 pb-28 pt-24 sm:px-8 sm:pt-28">
      {/* Header */}
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-[var(--mdn-font-display)] text-[32px] font-bold tracking-[-0.03em] text-white sm:text-[38px]">
          放映厅
        </h1>
      </div>

      {/* Immersive 4-Card Category Bento Showcase with Lucian #228 cursor-lit glowing borders */}
      <section aria-label="快捷分类卡片">
        <LucianGlowGrid
          ariaLabel="快捷分类卡片"
          items={immersiveCards.map((card) => {
            const active = category === card.key;
            return {
              key: card.key,
              active,
              onClick: () => setCategory(active ? 'all' : card.key),
              content: (
                <div className="relative flex h-full w-full flex-col justify-end p-5">
                  {card.sampleItem && (
                    <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                      <ArtworkFrame item={card.sampleItem} variant="landscape" className="h-full w-full" />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background: active
                        ? 'linear-gradient(180deg, rgba(10,10,12,0.18) 0%, rgba(16,14,8,0.9) 100%)'
                        : 'linear-gradient(180deg, rgba(10,10,12,0.26) 0%, rgba(10,10,12,0.88) 100%)',
                    }}
                  />
                  <div className="relative z-10">
                    <p className="font-[var(--mdn-font-display)] text-[22px] font-bold text-white">
                      {card.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-white/65">{card.subtitle}</p>
                    <p className="mdn-tabular mt-1.5 text-[11.5px] font-medium text-white/75">
                      {card.countLabel}
                    </p>
                  </div>
                </div>
              ),
            };
          })}
        />
      </section>

      {/* Display & Filter Toolbar */}
      <div className="flex flex-col gap-3.5 rounded-[16px] bg-white/[0.03] p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="mdn-no-scrollbar overflow-x-auto">
          <LucianTabs
            options={CATEGORY_TABS}
            value={category}
            onChange={setCategory}
            ariaLabel="影片分类筛选"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSourceId && (
            <button
              type="button"
              onClick={() =>
                setSourceFilter((prev) => (prev === activeSourceId ? 'all' : activeSourceId))
              }
              className={`h-9 rounded-full px-3.5 text-[12px] font-medium transition-colors ${
                sourceFilter === activeSourceId
                  ? 'bg-white text-[#111]'
                  : 'bg-white/[0.07] text-white/78 hover:bg-white/[0.14] hover:text-white'
              }`}
            >
              {sourceFilter === activeSourceId ? '当前源' : '仅当前源'}
            </button>
          )}

          {/* Source filter */}
          <select
            aria-label="筛选媒体源"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="mdn-glass h-9 cursor-pointer rounded-full px-3.5 text-[12.5px] font-medium text-white focus:outline-none"
          >
            <option value="all" className="bg-[#141213]">全部聚合</option>
            {sources.map((src) => (
              <option key={src.id} value={src.id} className="bg-[#141213]">
                {PROTOCOL_META[src.protocol].label} · {src.name}
              </option>
            ))}
          </select>

          {/* Sort */}
          <select
            aria-label="排序方式"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="mdn-glass h-9 cursor-pointer rounded-full px-3.5 text-[12.5px] font-medium text-white focus:outline-none"
          >
            <option value="added" className="bg-[#141213]">最近添加</option>
            <option value="rating" className="bg-[#141213]">评分最高</option>
            <option value="year" className="bg-[#141213]">上映年份</option>
            <option value="title" className="bg-[#141213]">片名排序</option>
          </select>

          {/* Orientation Toggle (横/竖海报) */}
          <button
            type="button"
            onClick={() => onChangeOrientation(orientation === 'portrait' ? 'landscape' : 'portrait')}
            title={orientation === 'portrait' ? '切换为横版剧照卡片' : '切换为竖版海报卡片'}
            className="mdn-glass-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium"
          >
            {orientation === 'portrait' ? (
              <>
                <RectangleVertical className="h-3.5 w-3.5" />
                <span>竖版</span>
              </>
            ) : (
              <>
                <RectangleHorizontal className="h-3.5 w-3.5" />
                <span>横版</span>
              </>
            )}
          </button>

          {/* Columns density cycler */}
          <button
            type="button"
            onClick={onCycleCols}
            title="切换每行显示个数"
            className="mdn-glass-btn mdn-tabular inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium"
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>{currentCols} 列</span>
          </button>

          {/* Grid / Collections / List */}
          <div className="mdn-glass inline-flex items-center gap-0.5 rounded-full p-0.5">
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-label="网格视图"
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                view === 'grid' ? 'bg-white/95 text-[#1a1a1a]' : 'text-white/70 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView('collections')}
              aria-label="合集视图"
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                view === 'collections' ? 'bg-white/95 text-[#1a1a1a]' : 'text-white/70 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              aria-label="列表视图"
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                view === 'list' ? 'bg-white/95 text-[#1a1a1a]' : 'text-white/70 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-[13px] text-white/55">
        <span>
          {category === 'all'
            ? '全部作品'
            : category === 'hdr4k'
              ? '4K HDR 专区'
              : KIND_LABEL[category]}{' '}
          · 共 <strong className="mdn-tabular font-semibold text-white">{filtered.length}</strong> 部
        </span>
      </div>

      {/* View Content */}
      {view === 'collections' ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {CURATED_COLLECTIONS.map((col) => {
            const members = col.itemIds
              .map((id) => items.find((m) => m.id === id))
              .filter((x): x is MediaItem => Boolean(x));
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => onSelectCollection(col)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-[18px] bg-[#121215] p-5 text-left transition-colors hover:bg-[#17171b]"
              >
                <div className="grid grid-cols-4 gap-2">
                  {members.slice(0, 4).map((m) => (
                    <div key={m.id} className="aspect-[3/4] overflow-hidden rounded-[10px] bg-black/40">
                      <ArtworkFrame
                        item={m}
                        variant="poster"
                        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <h3 className="font-[var(--mdn-font-display)] text-[19px] font-semibold text-white">
                    {col.title}
                  </h3>
                  <p className="mt-1 text-[13px] text-white/55">{col.description}</p>
                  <p className="mdn-tabular mt-2 text-[12px] text-white/70">
                    {members.length} 部
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        (() => {
          const suggestions: LucianFilterSuggestion[] = [];
          if (category !== 'all') {
            const withoutCat = items.filter(
              (m) => sourceFilter === 'all' || m.sourceIds.includes(sourceFilter)
            ).length;
            if (withoutCat > 0) {
              suggestions.push({
                key: 'cat',
                filterLabel: category === 'hdr4k' ? '4K HDR' : KIND_LABEL[category],
                resultCount: withoutCat,
                onRemove: () => setCategory('all'),
              });
            }
          }
          if (sourceFilter !== 'all') {
            const src = sources.find((s) => s.id === sourceFilter);
            const withoutSrc = items.filter((m) => {
              if (category === 'hdr4k') return m.format.includes('4K');
              if (category === 'all') return true;
              return m.kind === category;
            }).length;
            if (withoutSrc > 0) {
              suggestions.push({
                key: 'src',
                filterLabel: src?.name ?? '当前媒体源',
                resultCount: withoutSrc,
                onRemove: () => setSourceFilter('all'),
              });
            }
          }
          return (
            <LucianEmptySearch
              title="当前筛选条件下暂无影片"
              subtitle="试试放宽一个筛选条件，看看其他已挂载资源中的匹配作品"
              suggestions={suggestions}
              onResetAll={() => {
                setCategory('all');
                setSourceFilter('all');
              }}
            />
          );
        })()
      ) : view === 'list' ? (
        <div className="space-y-3">
          {filtered.map((item) => (
            <MediaListRow
              key={item.id}
              item={item}
              progress={progressMap[item.id]}
              isFavorite={favorites.has(item.id)}
              isWatched={watched.has(item.id)}
              onInspect={onInspect}
              onPlay={onPlay}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className={`grid gap-x-5 gap-y-8 ${gridClass}`}>
          {filtered.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              variant={orientation === 'landscape' ? 'landscape' : 'poster'}
              minimal={minimalPoster}
              progress={progressMap[item.id]}
              isFavorite={favorites.has(item.id)}
              isWatched={watched.has(item.id)}
              onInspect={onInspect}
              onPlay={onPlay}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
};
