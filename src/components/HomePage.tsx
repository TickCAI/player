import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarHeart,
  ChevronRight,
  Columns3,
  RectangleHorizontal,
  RectangleVertical,
  Search,
} from 'lucide-react';
import { CURATED_COLLECTIONS, KIND_LABEL } from '../data/catalog';
import { PROTOCOL_META } from '../data/sources';
import type {
  CuratedCollection,
  HomeViewMode,
  MediaItem,
  MediaSource,
  PosterOrientation,
  TrackingEntry,
  WatchProgress,
} from '../types/media';
import { progressPercent } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';
import { HeroSpotlight } from './HeroSpotlight';
import { MediaCard } from './MediaCard';
import { SourceLogo } from './SourceLogo';
import { LucianTabs } from './lucian/LucianTabs';

interface HomePageProps {
  items: MediaItem[];
  featuredItems: MediaItem[];
  heroIndex: number;
  onSelectHeroIndex: (index: number) => void;
  homeViewMode: HomeViewMode;
  onChangeHomeView: (mode: HomeViewMode) => void;
  sources: MediaSource[];
  activeSourceId?: string;
  progressMap: Record<string, WatchProgress>;
  trackingMap: Record<string, TrackingEntry>;
  favorites: Set<string>;
  watched: Set<string>;
  orientation: PosterOrientation;
  onChangeOrientation: (orientation: PosterOrientation) => void;
  portraitCols: 4 | 5 | 6;
  landscapeCols: 3 | 4 | 5;
  minimalPoster?: boolean;
  onCycleCols: () => void;
  onPlay: (item: MediaItem, episodeId?: string) => void;
  onInspect: (item: MediaItem) => void;
  onToggleFavorite: (itemId: string) => void;
  onOpenTracking: () => void;
  onSelectCollection: (col: CuratedCollection) => void;
  onNotify: (msg: string) => void;
}

const MOOD_TABS = [
  { id: 'all', label: '院线高分' },
  { id: '4k', label: '4K 典藏' },
  { id: 'series', label: '口碑剧集' },
  { id: 'doc', label: '纪录与动画' },
] as const;

const MOBILE_VIEW_TABS: Array<{ id: HomeViewMode; label: string }> = [
  { id: 'mine', label: '在看' },
  { id: 'discover', label: '发现' },
];

const COLLECTION_VIEW_TABS: Array<{ id: 'collage' | 'deck'; label: string }> = [
  { id: 'collage', label: '拼贴' },
  { id: 'deck', label: '叠卡' },
];

export const HomePage: React.FC<HomePageProps> = ({
  items,
  featuredItems,
  heroIndex,
  onSelectHeroIndex,
  homeViewMode,
  onChangeHomeView,
  sources,
  activeSourceId,
  progressMap,
  trackingMap,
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
  onOpenTracking,
  onSelectCollection,
  onNotify,
}) => {
  const [continueFilter, setContinueFilter] = useState<string>('all');
  const [trackSearch, setTrackSearch] = useState('');
  const [collectionView, setCollectionView] = useState<'collage' | 'deck'>('collage');
  const [moodTab, setMoodTab] = useState<(typeof MOOD_TABS)[number]['id']>('all');
  const [refreshing, setRefreshing] = useState(false);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const photoItems = useMemo(
    () => items.filter((m) => m.posterImage || m.heroImage),
    [items]
  );

  const groupedCollections = useMemo(() => {
    const groups: Array<{ name: string; collections: CuratedCollection[] }> = [];
    for (const col of CURATED_COLLECTIONS) {
      const name = col.group ?? '更多精选';
      const existing = groups.find((g) => g.name === name);
      if (existing) existing.collections.push(col);
      else groups.push({ name, collections: [col] });
    }
    return groups;
  }, []);

  const activeHero = featuredItems[heroIndex] ?? featuredItems[0];
  const heroResume = activeHero ? progressMap[activeHero.id]?.positionSec : undefined;

  const continueList = useMemo(() => {
    return Object.values(progressMap)
      .filter((p) => p.positionSec > 10 && !p.completed)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((p) => {
        const item = items.find((m) => m.id === p.itemId);
        return item ? { item, progress: p } : null;
      })
      .filter((x): x is { item: MediaItem; progress: WatchProgress } => x !== null)
      .filter(({ item }) => continueFilter === 'all' || item.sourceIds.includes(continueFilter));
  }, [items, progressMap, continueFilter]);

  const trackingShows = useMemo(() => {
    const q = trackSearch.trim().toLowerCase();
    return items
      .filter((m) => m.episodes && m.episodes.length > 0)
      .filter((m) => !q || m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q));
  }, [items, trackSearch]);

  const top10Items = useMemo(() => {
    return items
      .filter((m) => typeof m.isTop10 === 'number')
      .sort((a, b) => (a.isTop10 ?? 99) - (b.isTop10 ?? 99));
  }, [items]);

  const moodItems = useMemo(() => {
    if (moodTab === '4k') return items.filter((m) => m.format.includes('4K'));
    if (moodTab === 'series') return items.filter((m) => m.kind === 'series');
    if (moodTab === 'doc') return items.filter((m) => m.kind === 'documentary' || m.kind === 'animation');
    return [...items].sort((a, b) => b.rating - a.rating);
  }, [items, moodTab]);

  const favoriteItems = useMemo(
    () => items.filter((m) => favorites.has(m.id)),
    [items, favorites]
  );

  const handleRefreshContinue = () => {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    setRefreshing(true);
    refreshTimerRef.current = window.setTimeout(() => {
      setRefreshing(false);
      onNotify('已从所有媒体源同步最新播放进度');
      refreshTimerRef.current = null;
    }, 650);
  };

  const dayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const currentCols = orientation === 'landscape' ? landscapeCols : portraitCols;
  const posterGridClass =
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

  const ambientRgb = activeHero?.ambientRgb ?? '64, 54, 42';

  return (
    <div
      className="relative pb-28"
      style={{ '--mdn-ambient-rgb': ambientRgb } as React.CSSProperties}
    >
      {/* Subtle film-matched ambient bleed underneath Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 opacity-75 transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse 75% 42% at 50% 62%, rgba(${ambientRgb}, 0.24), transparent 72%)`,
        }}
      />

      <HeroSpotlight
        items={featuredItems}
        activeIndex={heroIndex}
        onSelectIndex={onSelectHeroIndex}
        onPlay={(item) => onPlay(item)}
        onInspect={onInspect}
        isFavorite={activeHero ? favorites.has(activeHero.id) : false}
        onToggleFavorite={onToggleFavorite}
        resumePosition={heroResume}
      />

      {/* Mobile View Mode Switcher (在看 / 发现) using LucianTabs #416 */}
      <div className="mx-auto mt-2 flex max-w-[1440px] justify-center px-5 sm:hidden">
        <LucianTabs
          options={MOBILE_VIEW_TABS}
          value={homeViewMode}
          onChange={onChangeHomeView}
          ariaLabel="切换首页视图"
          className="w-full justify-between"
        />
      </div>

      {/* ================ VIEW 1: 在看 (Mine) ================ */}
      {homeViewMode === 'mine' && (
        <div className="mx-auto max-w-[1440px] space-y-14 px-5 pt-4 sm:px-8">
          {/* Continue Watching with Server Source Pills */}
          <section aria-label="继续观看">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-[var(--mdn-font-display)] text-[22px] font-semibold text-white">
                  继续观看
                </h2>
                <div className="mdn-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setContinueFilter('all')}
                    className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                      continueFilter === 'all'
                        ? 'bg-white/95 text-[#1a1a1a]'
                        : 'bg-white/[0.08] text-white/70 hover:bg-white/[0.14] hover:text-white'
                    }`}
                  >
                    全部聚合
                  </button>
                  {activeSourceId && (
                    <button
                      type="button"
                      onClick={() =>
                        setContinueFilter(continueFilter === activeSourceId ? 'all' : activeSourceId)
                      }
                      className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                        continueFilter === activeSourceId
                          ? 'bg-white/95 text-[#111]'
                          : 'bg-white/[0.08] text-white/70 hover:bg-white/[0.14] hover:text-white'
                      }`}
                    >
                      当前源
                    </button>
                  )}
                  {sources.slice(0, 4).map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setContinueFilter(src.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${
                        continueFilter === src.id
                          ? 'bg-white/95 text-[#1a1a1a]'
                          : 'bg-white/[0.08] text-white/70 hover:bg-white/[0.14] hover:text-white'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: PROTOCOL_META[src.protocol].color }}
                      />
                      <span>{PROTOCOL_META[src.protocol].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleRefreshContinue}
                title="刷新继续观看"
                aria-label="刷新继续观看"
                className="inline-flex h-9 items-center gap-1 rounded-full bg-white/[0.07] px-3 text-white/75 transition-colors hover:bg-white/95 hover:text-[#1a1a1a]"
              >
                <span className={`inline-flex items-end gap-[2.5px] ${refreshing ? 'opacity-100' : 'opacity-70'}`}>
                  <i className="mdn-wave-bar" />
                  <i className="mdn-wave-bar" />
                  <i className="mdn-wave-bar" />
                  <i className="mdn-wave-bar" />
                </span>
              </button>
            </div>

            {continueList.length === 0 ? (
              <div className="mt-5 rounded-[20px] border border-white/[0.08] bg-white/[0.03] px-6 py-10 text-center text-[14px] text-white/55">
                当前来源下暂无未看完的影片
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {continueList.map(({ item, progress }) => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    variant="landscape"
                    progress={progress}
                    isFavorite={favorites.has(item.id)}
                    isWatched={watched.has(item.id)}
                    onInspect={onInspect}
                    onPlay={onPlay}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 正在追剧 — open canvas, zero nested box-in-box */}
          <section aria-label="正在追剧" className="border-t border-white/[0.06] pt-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <h2 className="font-[var(--mdn-font-display)] text-[22px] font-semibold text-white">
                  正在追剧
                </h2>
                <button
                  type="button"
                  onClick={onOpenTracking}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-[12px] font-medium text-white/78 transition-colors hover:bg-white/95 hover:text-[#111]"
                >
                  <CalendarHeart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>日历</span>
                </button>
              </div>

              <div className="relative w-full sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={trackSearch}
                  onChange={(e) => setTrackSearch(e.target.value)}
                  placeholder="筛选剧集…"
                  className="h-8.5 w-full rounded-full bg-white/[0.07] pl-8.5 pr-3 text-[12.5px] text-white placeholder:text-white/38 focus:bg-white/[0.11] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
              {trackingShows.map((show) => {
                const totalEps = show.episodes?.length ?? 1;
                const track = trackingMap[show.id];
                const curEp =
                  track?.currentEpisode ?? (show.episodes?.filter((e) => e.watched).length || 0);
                const pct = progressPercent(curEp, totalEps);
                const primarySource = sources.find((s) => show.sourceIds.includes(s.id));

                return (
                  <button
                    key={show.id}
                    type="button"
                    onClick={() => onInspect(show)}
                    className="group flex gap-3.5 rounded-[14px] p-2.5 text-left transition-colors duration-200 hover:bg-white/[0.05]"
                  >
                    <div className="relative h-[104px] w-[72px] shrink-0 overflow-hidden rounded-[10px] bg-[#111113]">
                      <ArtworkFrame item={show} variant="poster" className="h-full w-full" />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-[var(--mdn-font-display)] text-[15px] font-medium text-white/94 group-hover:text-white">
                            {show.title}
                          </p>
                          {primarySource && <SourceLogo protocol={primarySource.protocol} size="sm" />}
                        </div>
                        <p className="mt-1 text-[12px] text-white/48">
                          {typeof show.airDay === 'number'
                            ? `每周${dayNames[show.airDay]?.slice(1) ?? ''} ${show.airTime ?? ''}`
                            : `${show.year} · ${totalEps} 集全`}
                        </p>
                        <p className="mt-1 truncate text-[12px] text-white/68">
                          {show.nextEpisodeLabel ?? show.episodes?.[0]?.title}
                        </p>
                      </div>
                      <div className="mt-2">
                        <div className="mb-1 flex items-center justify-between text-[11px] text-white/46">
                          <span className="mdn-tabular">
                            {curEp} / {totalEps} 集
                          </span>
                          <span className="mdn-tabular text-white/75">
                            {Math.round(pct)}%
                          </span>
                        </div>
                        <div className="h-[2.5px] overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full rounded-full bg-white transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 原版海报墙 · 热门影片 */}
          <section aria-label="热门影片" className="border-t border-white/[0.06] pt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-[var(--mdn-font-display)] text-[22px] font-semibold text-white">
                  热门片库
                </h2>
                <span className="mdn-tabular text-[12.5px] text-white/42">{items.length} 部</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeOrientation(orientation === 'portrait' ? 'landscape' : 'portrait')
                  }
                  title={orientation === 'portrait' ? '切换为横版剧照卡片' : '切换为竖版海报卡片'}
                  className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
                >
                  {orientation === 'portrait' ? (
                    <>
                      <RectangleVertical className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>竖版</span>
                    </>
                  ) : (
                    <>
                      <RectangleHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>横版</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onCycleCols}
                  title="切换每行显示个数"
                  className="mdn-glass-btn mdn-tabular inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
                >
                  <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{currentCols} 列</span>
                </button>
              </div>
            </div>
            <div className={`mt-5 grid gap-x-5 gap-y-7 ${posterGridClass}`}>
              {items.map((item) => (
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
          </section>

          {/* 我的收藏 shelf */}
          {favoriteItems.length > 0 && (
            <section aria-label="我的收藏">
              <h2 className="font-[var(--mdn-font-display)] text-[22px] font-semibold text-white">
                我的收藏
              </h2>
              <div className={`mt-5 grid gap-x-5 gap-y-7 ${posterGridClass}`}>
                {favoriteItems.slice(0, 5).map((item) => (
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
            </section>
          )}
        </div>
      )}

      {/* ================ VIEW 2: 发现 (Magazine Collage Grouping / 杂志式拼贴分组) ================ */}
      {homeViewMode === 'discover' && (
        <div className="mx-auto max-w-[1440px] space-y-14 px-5 pt-4 sm:px-8">
          {/* 1. Magazine Poster Collage Banners (2-column tilted mosaic) / Toggleable Fan-Out Decks */}
          <section aria-label="精选专题拼贴">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-[var(--mdn-font-display)] text-[22px] font-semibold text-white">
                精选专题
              </h2>

              <LucianTabs
                options={COLLECTION_VIEW_TABS}
                value={collectionView}
                onChange={setCollectionView}
                ariaLabel="切换专题展示方式"
              />
            </div>

            {collectionView === 'collage' ? (
              <div className="mt-8 space-y-10">
                {groupedCollections.map((grp) => (
                  <div key={grp.name}>
                    <h3 className="mb-4 font-[var(--mdn-font-display)] text-[17px] font-semibold tracking-[0.01em] text-white/88">
                      {grp.name}
                    </h3>
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                      {grp.collections.map((col) => {
                        const colItems = col.itemIds
                          .map((id) => items.find((m) => m.id === id))
                          .filter((x): x is MediaItem => Boolean(x));

                        // Build a lush 9-tile slanted poster mosaic prioritizing collection artwork then real photos
                        const mosaicSeed: MediaItem[] = [];
                        const seen = new Set<string>();
                        for (const m of [...colItems, ...photoItems, ...items]) {
                          if (!seen.has(m.id)) {
                            seen.add(m.id);
                            mosaicSeed.push(m);
                          }
                        }
                        const mosaicTiles: MediaItem[] = [];
                        for (let i = 0; i < 9; i++) {
                          const pick = mosaicSeed[i % Math.max(1, mosaicSeed.length)];
                          if (pick) mosaicTiles.push(pick);
                        }
                        const tint = col.tint ?? '#232328';

                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => onSelectCollection(col)}
                            style={{ backgroundColor: tint }}
                            className="group relative flex min-h-[192px] w-full items-center overflow-hidden rounded-[18px] text-left shadow-[0_14px_36px_rgba(0,0,0,0.34)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_46px_rgba(0,0,0,0.46)] sm:min-h-[206px]"
                          >
                            {/* Slanted multi-column poster mosaic on right side */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute -bottom-10 -right-8 -top-10 w-[62%] sm:w-[58%]"
                            >
                              <div className="mdn-collage-wall grid h-full grid-cols-3 gap-2.5">
                                {mosaicTiles.map((tile, i) => {
                                  const colShift =
                                    i % 3 === 0
                                      ? '-translate-y-5'
                                      : i % 3 === 1
                                        ? 'translate-y-3'
                                        : '-translate-y-2';
                                  return (
                                    <div
                                      key={`${col.id}-tile-${i}`}
                                      className={`aspect-[2/3] overflow-hidden rounded-[8px] bg-black/40 shadow-[0_8px_20px_rgba(0,0,0,0.48)] ${colShift}`}
                                    >
                                      <ArtworkFrame
                                        item={tile}
                                        variant="poster"
                                        className="h-full w-full"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Matte tint gradient seamlessly dissolving posters into left typography */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: `linear-gradient(90deg, ${tint} 0%, ${tint} 36%, rgba(16,16,20,0.68) 54%, rgba(16,16,20,0.12) 78%, rgba(16,16,20,0.28) 100%)`,
                              }}
                            />

                            {/* Clean left editorial copy */}
                            <div className="relative z-10 flex max-w-[54%] flex-col justify-center p-6 sm:p-7">
                              <span className="text-[11.5px] font-medium text-white/50">
                                {grp.name}
                              </span>
                              <h4 className="mt-1.5 font-[var(--mdn-font-display)] text-[22px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[25px]">
                                {col.title}
                              </h4>
                              <p className="mt-1.5 truncate text-[12px] text-white/58">
                                <span className="mdn-tabular">{colItems.length}</span> 部 ·{' '}
                                {col.subtitle}
                              </p>
                              <span className="mt-5 inline-flex items-center gap-0.5 text-[12.5px] font-medium text-white/85 transition-colors group-hover:text-white">
                                <span>查看全部</span>
                                <ChevronRight
                                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                                  aria-hidden="true"
                                />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {CURATED_COLLECTIONS.map((col) => {
                  const colItems = col.itemIds
                    .map((id) => items.find((m) => m.id === id))
                    .filter((x): x is MediaItem => Boolean(x));
                  const stackCards = colItems.slice(0, 3);
                  while (stackCards.length < 3 && colItems[0]) {
                    stackCards.push(colItems[0]);
                  }

                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => onSelectCollection(col)}
                      className="group flex flex-col items-center rounded-[18px] bg-white/[0.03] px-4 pb-5 pt-7 text-center transition-colors duration-300 hover:bg-white/[0.06]"
                    >
                      <div className="mdn-deck-stack">
                        {stackCards.map((card, i) => (
                          <div key={`${col.id}-${card.id}-${i}`} className="mdn-deck-card">
                            <ArtworkFrame item={card} variant="poster" className="h-full w-full" />
                          </div>
                        ))}
                      </div>

                      <div className="mt-5">
                        <p className="inline-flex items-center gap-0.5 font-[var(--mdn-font-display)] text-[15px] font-semibold text-white">
                          <span>{col.title}</span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </p>
                        <p className="mt-1 text-[12px] text-white/50">
                          {col.subtitle} · {colItems.length} 部
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Top 10 Rank Shelf with Giant Outlined Numerals */}
          <section aria-label="本周口碑榜">
            <h2 className="font-[var(--mdn-font-display)] text-[24px] font-semibold text-white">
              本周口碑排行
            </h2>
            <div className="mdn-no-scrollbar mt-6 flex gap-8 overflow-x-auto pb-4 pr-6">
              {top10Items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onInspect(item)}
                  className="group flex shrink-0 items-end text-left"
                >
                  <span className="mdn-rank-num -mr-4 pb-2">{idx + 1}</span>
                  <div className="relative z-10 w-[166px] sm:w-[184px]">
                    <div className="aspect-[3/4] overflow-hidden rounded-[14px] bg-[#111113] transition-transform duration-300 group-hover:-translate-y-1">
                      <ArtworkFrame item={item} variant="poster" className="h-full w-full" />
                    </div>
                    <p className="mt-2.5 truncate font-[var(--mdn-font-display)] text-[14px] font-medium text-white/92 group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="mdn-tabular mt-0.5 text-[12px] text-white/48">
                      {KIND_LABEL[item.kind]} · {item.rating.toFixed(1)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 4. Segmented Mood / Genre Discovery Shelf */}
          <section aria-label="分类发现">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-[var(--mdn-font-display)] text-[24px] font-semibold text-white">
                按氛围探索
              </h2>

              <LucianTabs
                options={MOOD_TABS}
                value={moodTab}
                onChange={setMoodTab}
                ariaLabel="按氛围探索分类"
              />
            </div>

            <div className={`mt-6 grid gap-x-5 gap-y-7 ${posterGridClass}`}>
              {moodItems.map((item) => (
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
          </section>
        </div>
      )}
    </div>
  );
};
