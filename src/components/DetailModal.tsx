import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  CalendarHeart,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Heart,
  Images,
  Pencil,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { KIND_LABEL } from '../data/catalog';
import { PROTOCOL_META } from '../data/sources';
import type { MediaItem, TrackingEntry, WatchProgress } from '../types/media';
import { formatDuration, formatTimecode, progressPercent } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';
import { SourceLogo } from './SourceLogo';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
  'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
  'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
  'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
  'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)',
  'linear-gradient(135deg, #059669 0%, #047857 100%)',
];

interface DetailModalProps {
  item: MediaItem;
  catalog?: MediaItem[];
  ambientBlur?: boolean;
  progress?: WatchProgress;
  tracking?: TrackingEntry;
  isFavorite: boolean;
  isWatched: boolean;
  onClose: () => void;
  onPlay: (item: MediaItem, episodeId?: string, versionId?: string) => void;
  onSelectRelated?: (item: MediaItem) => void;
  onToggleFavorite: (itemId: string) => void;
  onToggleWatched: (itemId: string) => void;
  onUpdateTracking: (itemId: string, currentEpisode: number, totalEpisodes: number) => void;
  onNotify: (msg: string) => void;
}

export const DetailModal: React.FC<DetailModalProps> = ({
  item,
  catalog = [],
  ambientBlur = true,
  progress,
  tracking,
  isFavorite,
  isWatched,
  onClose,
  onPlay,
  onSelectRelated,
  onToggleFavorite,
  onToggleWatched,
  onUpdateTracking,
  onNotify,
}) => {
  const [selectedVersionId, setSelectedVersionId] = useState(item.versions[0]?.id ?? '');
  const [specsExpanded, setSpecsExpanded] = useState(false);
  const [epReverse, setEpReverse] = useState(false);
  const [epJump, setEpJump] = useState('');
  const [rematchOpen, setRematchOpen] = useState(false);
  const [rematchQuery, setRematchQuery] = useState(item.title);
  const [rematchOverride, setRematchOverride] = useState<{
    title: string;
    originalTitle: string;
    tmdbId: string;
    rating: number;
    year: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  const activeVersion =
    item.versions.find((v) => v.id === selectedVersionId) ?? item.versions[0];

  useEffect(() => {
    setSelectedVersionId(item.versions[0]?.id ?? '');
    setRematchQuery(item.title);
    setRematchOverride(null);
    setRematchOpen(false);
    setLightboxIdx(null);
  }, [item]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const relatedItems = useMemo(() => {
    const colSet = new Set(item.collectionIds ?? []);
    return catalog
      .filter((m) => m.id !== item.id)
      .sort((a, b) => {
        const aScore =
          (a.kind === item.kind ? 2 : 0) +
          ((a.collectionIds ?? []).some((id) => colSet.has(id)) ? 3 : 0);
        const bScore =
          (b.kind === item.kind ? 2 : 0) +
          ((b.collectionIds ?? []).some((id) => colSet.has(id)) ? 3 : 0);
        return bScore - aScore || b.rating - a.rating;
      })
      .slice(0, 5);
  }, [catalog, item]);

  const stills = useMemo(() => {
    const entries: Array<{ id: string; src?: string; label: string; fallbackItem: MediaItem }> = [];
    if (item.heroImage) {
      entries.push({ id: `${item.id}-hero`, src: item.heroImage, label: `${item.title} · 主视觉剧照`, fallbackItem: item });
    }
    if (item.posterImage) {
      entries.push({ id: `${item.id}-poster`, src: item.posterImage, label: `${item.title} · 典藏海报`, fallbackItem: item });
    }
    relatedItems.slice(0, 4).forEach((rel, idx) => {
      if (rel.heroImage) {
        entries.push({
          id: `${item.id}-still-${idx}`,
          src: rel.heroImage,
          label: `氛围参考帧 0${idx + 1} · ${rel.format}`,
          fallbackItem: rel,
        });
      }
    });
    if (entries.length === 0) {
      entries.push({ id: `${item.id}-fallback`, label: `${item.title} · 剧照预览`, fallbackItem: item });
    }
    return entries;
  }, [item, relatedItems]);

  const rematchCandidates = useMemo(() => {
    const q = rematchQuery.trim().toLowerCase();
    const pool = catalog.length > 0 ? catalog : [item];
    if (!q) return pool.slice(0, 4);
    const hits = pool.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.originalTitle.toLowerCase().includes(q) ||
        m.tmdbId.includes(q)
    );
    return (hits.length > 0 ? hits : pool).slice(0, 4);
  }, [catalog, item, rematchQuery]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (lightboxIdx !== null) {
        if (e.key === 'Escape') {
          setLightboxIdx(null);
        } else if (e.key === 'ArrowLeft') {
          setLightboxIdx((i) => (i === null ? null : (i - 1 + stills.length) % stills.length));
        } else if (e.key === 'ArrowRight') {
          setLightboxIdx((i) => (i === null ? null : (i + 1) % stills.length));
        }
        return;
      }
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIdx, onClose, stills.length]);

  const displayTitle = rematchOverride?.title ?? item.title;
  const displayOriginal = rematchOverride?.originalTitle ?? item.originalTitle;
  const displayTmdbId = rematchOverride?.tmdbId ?? item.tmdbId;
  const displayRating = rematchOverride?.rating ?? item.rating;
  const displayYear = rematchOverride?.year ?? item.year;

  const pct = progress ? progressPercent(progress.positionSec, progress.durationSec) : 0;
  const resumeEpisode = progress?.episodeId
    ? item.episodes?.find((ep) => ep.id === progress.episodeId)
    : undefined;

  const episodes = item.episodes ? (epReverse ? [...item.episodes].reverse() : item.episodes) : [];
  const totalEps = item.episodes?.length ?? 0;
  const trackedEp = tracking?.currentEpisode ?? (item.episodes?.filter((e) => e.watched).length || 0);

  const handleJumpEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(epJump);
    if (!item.episodes || !Number.isFinite(num)) return;
    const hit = item.episodes.find((ep) => ep.number === num);
    if (hit) {
      onPlay(item, hit.id, selectedVersionId);
    } else {
      onNotify(`未找到第 ${num} 集`);
    }
  };

  const handleRefreshSources = () => {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    setRefreshing(true);
    refreshTimerRef.current = window.setTimeout(() => {
      setRefreshing(false);
      onNotify(`已刷新《${displayTitle}》的 ${item.versions.length} 个媒体源版本`);
      refreshTimerRef.current = null;
    }, 650);
  };

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] overflow-y-auto bg-[#070709]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mdn-detail-title"
    >
      {/* Full-bleed fixed atmospheric backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <ArtworkFrame
          item={item}
          variant="landscape"
          className={`h-full w-full scale-105 opacity-45 transition-[filter] duration-300 ${
            ambientBlur ? 'blur-[18px]' : 'blur-0'
          }`}
          priority
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,6,8,0.62) 0%, rgba(7,7,9,0.88) 46%, #070709 100%)',
          }}
        />
      </div>

      {/* Back Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="返回"
        className="mdn-glass-btn fixed left-5 top-5 z-30 flex h-11 w-11 items-center justify-center rounded-full"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="relative z-10 mx-auto max-w-[1220px] px-5 pb-24 pt-24 sm:px-8">
        {/* Hero Lockup (Poster + Meta + Actions) */}
        <section className="flex flex-col gap-8 md:flex-row md:items-end md:gap-10">
          {/* 3D Poster Card */}
          <div className="w-[190px] shrink-0 overflow-hidden rounded-[22px] border border-white/15 bg-[#121215] shadow-[0_24px_60px_rgba(0,0,0,0.62)] sm:w-[230px]">
            <div className="aspect-[3/4]">
              <ArtworkFrame item={item} variant="poster" className="h-full w-full" priority />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-[var(--mdn-gold-light)]">
              <span>{displayOriginal}</span>
              <span className="text-white/30">·</span>
              <span className="mdn-tabular text-white/60">TMDB #{displayTmdbId}</span>
              {rematchOverride && (
                <button
                  type="button"
                  onClick={() => {
                    setRematchOverride(null);
                    onNotify('已还原原始 TMDB 元数据绑定');
                  }}
                  className="rounded-full bg-[var(--mdn-gold)]/20 px-2 py-0.5 text-[11px] text-[var(--mdn-gold-light)] hover:bg-[var(--mdn-gold)]/35"
                >
                  已重匹配 · 还原
                </button>
              )}
            </div>

            <h2
              id="mdn-detail-title"
              className="mt-2 font-[var(--mdn-font-display)] text-[34px] font-bold leading-tight tracking-[-0.03em] text-white sm:text-[46px]"
            >
              {displayTitle}
            </h2>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13.5px] text-white/75">
              <span className="mdn-tabular font-semibold text-[var(--mdn-gold-light)]">
                TMDB {displayRating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{KIND_LABEL[item.kind]}</span>
              <span aria-hidden="true">·</span>
              <span className="mdn-tabular">{displayYear}</span>
              <span aria-hidden="true">·</span>
              <span className="mdn-tabular">
                {totalEps > 0 ? `共 ${totalEps} 集` : formatDuration(item.durationSec)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{item.region}</span>
            </div>

            <p className="mt-4 max-w-2xl text-[15px] leading-[1.75] text-white/78">
              {item.synopsis}
            </p>

            {/* Primary Actions Bar */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(item, resumeEpisode?.id, selectedVersionId)}
                className="relative inline-flex min-h-[48px] items-center gap-2.5 overflow-hidden rounded-full bg-white px-7 py-2.5 text-[14.5px] font-semibold text-[#111] shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-transform hover:scale-[1.02] active:scale-[0.97]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {pct > 2
                    ? resumeEpisode
                      ? `继续第 ${resumeEpisode.number} 集`
                      : `继续观看 (${Math.round(pct)}%)`
                    : '立即播放'}
                </span>
                {pct > 1 && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--mdn-gold)]"
                    style={{ width: `${pct}%` }}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(item.id)}
                aria-label={isFavorite ? '取消收藏' : '加入收藏'}
                className={`mdn-glass-btn flex h-12 w-12 items-center justify-center rounded-full ${
                  isFavorite ? '!border-[var(--mdn-gold)]/60 !text-[var(--mdn-gold-light)]' : ''
                }`}
              >
                <Heart className={`h-4.5 w-4.5 ${isFavorite ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onToggleWatched(item.id)}
                title={isWatched ? '取消已看' : '标记已看'}
                className={`mdn-glass-btn inline-flex h-12 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium ${
                  isWatched ? '!border-[var(--mdn-gold)]/60 !text-[var(--mdn-gold-light)]' : ''
                }`}
              >
                <Check className="h-4 w-4" />
                <span>{isWatched ? '已看' : '标记已看'}</span>
              </button>

              <button
                type="button"
                onClick={() => setRematchOpen((v) => !v)}
                title="重新匹配 TMDB"
                aria-label="重新匹配 TMDB"
                className="mdn-glass-btn flex h-12 w-12 items-center justify-center rounded-full"
              >
                <Pencil className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleRefreshSources}
                title="刷新资源版本"
                aria-label="刷新资源版本"
                className="mdn-glass-btn flex h-12 w-12 items-center justify-center rounded-full"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* TMDB Rematch Inline Panel with live candidate list */}
            {rematchOpen && (
              <div className="mdn-glass-panel mdn-sheet-in mt-4 max-w-xl rounded-[18px] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-medium text-white/75">
                    重新刮削匹配 TMDB 条目（点击下方候选立即绑定）
                  </p>
                  <button
                    type="button"
                    onClick={() => setRematchOpen(false)}
                    aria-label="关闭重匹配"
                    className="rounded-full p-1 text-white/45 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={rematchQuery}
                  onChange={(e) => setRematchQuery(e.target.value)}
                  placeholder="输入片名、原名或 TMDB ID…"
                  className="mt-2.5 h-9 w-full rounded-full border border-white/15 bg-black/35 px-4 text-[13px] text-white focus:border-[var(--mdn-gold)] focus:outline-none"
                />
                <div className="mt-3 space-y-1.5">
                  {rematchCandidates.map((cand) => {
                    const active = displayTmdbId === cand.tmdbId;
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => {
                          setRematchOverride({
                            title: cand.title,
                            originalTitle: cand.originalTitle,
                            tmdbId: cand.tmdbId,
                            rating: cand.rating,
                            year: cand.year,
                          });
                          setRematchOpen(false);
                          onNotify(`已重新绑定至 TMDB #${cand.tmdbId}《${cand.title}》`);
                        }}
                        className={`flex w-full items-center gap-3 rounded-[12px] border p-2 text-left transition-colors ${
                          active
                            ? 'border-[var(--mdn-gold)]/60 bg-[var(--mdn-gold-soft)]'
                            : 'border-white/[0.08] bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                        }`}
                      >
                        <div className="h-12 w-8 shrink-0 overflow-hidden rounded-[6px]">
                          <ArtworkFrame item={cand} variant="poster" className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {cand.title}
                            <span className="ml-2 text-[11.5px] font-normal text-white/50">
                              {cand.year}
                            </span>
                          </p>
                          <p className="mdn-tabular truncate text-[11.5px] text-white/55">
                            {cand.originalTitle} · TMDB #{cand.tmdbId} · ★ {cand.rating.toFixed(1)}
                          </p>
                        </div>
                        {active && (
                          <span className="shrink-0 rounded-full bg-[var(--mdn-gold)] px-2 py-0.5 text-[10.5px] font-semibold text-[#111]">
                            当前
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Multi-Server Source / Version Selector (mirrors pwDetailSourceScroller) */}
        <section aria-label="播放版本与服务器来源" className="mt-12">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-[var(--mdn-font-display)] text-[18px] font-semibold text-white">
              选择播放版本 · 多源聚合
            </h3>
            <span className="mdn-tabular text-[12.5px] text-white/50">
              发现 {item.versions.length} 个可用片源
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {item.versions.map((ver) => {
              const active = activeVersion?.id === ver.id;
              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => setSelectedVersionId(ver.id)}
                  className={`flex items-center gap-3 rounded-[18px] border p-3.5 text-left transition-all ${
                    active
                      ? 'border-white/70 bg-white/95 text-[#1a1a1a] shadow-[0_12px_28px_rgba(0,0,0,0.38)]'
                      : 'border-white/10 bg-white/[0.05] text-white hover:border-white/25 hover:bg-white/[0.1]'
                  }`}
                >
                  <SourceLogo protocol={ver.protocol} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold">{ver.label}</p>
                    <p
                      className={`mdn-tabular mt-0.5 truncate text-[12px] ${
                        active ? 'text-black/60' : 'text-white/55'
                      }`}
                    >
                      {ver.resolution} · {ver.hdr} · {ver.fileSize}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Episodes Rail (with reverse, jump-to, and tracking controls) */}
        {item.episodes && item.episodes.length > 0 && (
          <section aria-label="选集列表" className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h3 className="font-[var(--mdn-font-display)] text-[18px] font-semibold text-white">
                  剧集列表
                </h3>
                <span className="mdn-tabular text-[12.5px] text-white/50">
                  已追 {trackedEp} / {totalEps} 集
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEpReverse((r) => !r)}
                  className={`mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] ${
                    epReverse ? '!bg-white/95 !text-[#111]' : ''
                  }`}
                >
                  <ArrowDownUp className="h-3.5 w-3.5" />
                  <span>{epReverse ? '倒序' : '正序'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(totalEps, trackedEp + 1);
                    onUpdateTracking(item.id, next, totalEps);
                    onNotify(`追剧进度已更新至第 ${next} 集`);
                  }}
                  className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px]"
                >
                  <CalendarHeart className="h-3.5 w-3.5" />
                  <span>推进追剧进度</span>
                </button>

                <form onSubmit={handleJumpEpisode} className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={totalEps}
                    value={epJump}
                    onChange={(e) => setEpJump(e.target.value)}
                    placeholder="集数"
                    className="mdn-tabular h-8 w-16 rounded-full border border-white/15 bg-black/35 px-3 text-[12px] text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="mdn-glass-btn h-8 rounded-full px-3 text-[12px]"
                  >
                    跳转
                  </button>
                </form>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {episodes.map((ep) => {
                const isCurrent = progress?.episodeId === ep.id;
                const isDone = ep.number <= trackedEp;
                const epPct = isCurrent
                  ? progressPercent(progress.positionSec, ep.durationSec)
                  : isDone
                    ? 100
                    : 0;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onPlay(item, ep.id, selectedVersionId)}
                    className={`group flex flex-col justify-between rounded-[18px] border p-4 text-left transition-all ${
                      isCurrent
                        ? 'border-[var(--mdn-gold)]/55 bg-white/[0.08]'
                        : 'border-white/[0.08] bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-white group-hover:text-[var(--mdn-gold-light)]">
                          <span className="mdn-tabular mr-2 text-white/50">EP {ep.number}</span>
                          {ep.title}
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-white/58">
                          {ep.summary}
                        </p>
                      </div>
                      <span className="mdn-tabular shrink-0 text-[11.5px] text-white/45">
                        {formatDuration(ep.durationSec)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/12">
                        <div
                          className="h-full bg-[var(--mdn-gold)]"
                          style={{ width: `${epPct}%` }}
                        />
                      </div>
                      {ep.airDate && (
                        <span className="mdn-tabular text-[11px] text-white/40">{ep.airDate}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Technical MediaInfo Specs Panel (mirrors pwDetailInfoPanel) */}
        {activeVersion && (
          <section
            aria-label="媒体技术规格"
            className="mt-12 rounded-[24px] border border-white/[0.1] bg-white/[0.04] p-5 backdrop-blur-xl sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-[var(--mdn-font-display)] text-[17px] font-semibold text-white">
                  MediaInfo 媒体参数
                </h3>
                <p className="mt-0.5 text-[12px] text-white/50">
                  {PROTOCOL_META[activeVersion.protocol].label} · {activeVersion.serverName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSpecsExpanded((s) => !s)}
                className="mdn-glass-btn inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px]"
              >
                <span>{specsExpanded ? '收起详情' : '展开完整参数'}</span>
                {specsExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: '文件大小', val: activeVersion.fileSize },
                { label: '视频码率', val: activeVersion.bitrate },
                { label: '分辨率', val: activeVersion.resolution },
                { label: '动态范围', val: activeVersion.hdr },
                { label: '音轨格式', val: `${activeVersion.audio} (${activeVersion.channels})` },
                { label: '容器 / 字幕', val: `${activeVersion.container} · ${activeVersion.subtitles}` },
              ].map((spec) => (
                <div key={spec.label} className="rounded-[14px] bg-black/25 p-3">
                  <p className="text-[11px] text-white/45">{spec.label}</p>
                  <p className="mdn-tabular mt-1 truncate text-[13.5px] font-semibold text-white">
                    {spec.val}
                  </p>
                </div>
              ))}
            </div>

            {specsExpanded && (
              <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-white/[0.08] pt-4 text-[13px] sm:grid-cols-4">
                <div>
                  <span className="text-white/45">编码器：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.videoCodec}</span>
                </div>
                <div>
                  <span className="text-white/45">Profile：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.videoProfile}</span>
                </div>
                <div>
                  <span className="text-white/45">帧率：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.frameRate}</span>
                </div>
                <div>
                  <span className="text-white/45">位深：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.bitDepth}</span>
                </div>
                <div>
                  <span className="text-white/45">原色：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.colorPrimaries}</span>
                </div>
                <div>
                  <span className="text-white/45">色彩空间：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.colorSpace}</span>
                </div>
                <div>
                  <span className="text-white/45">音频编码：</span>
                  <span className="text-white/85">{activeVersion.audioFormat}</span>
                </div>
                <div>
                  <span className="text-white/45">声道数：</span>
                  <span className="mdn-tabular text-white/85">{activeVersion.channels}</span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Stills Gallery */}
        <section aria-label="精选剧照画廊" className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-[var(--mdn-font-display)] text-[18px] font-semibold text-white">
              <Images className="h-4.5 w-4.5 text-[var(--mdn-gold-light)]" aria-hidden="true" />
              <span>精选剧照与视觉帧</span>
            </h3>
            <span className="mdn-tabular text-[12px] text-white/45">
              点击放大 · 支持 ← / → 切换
            </span>
          </div>
          <div className="mdn-no-scrollbar mt-4 flex gap-4 overflow-x-auto pb-2">
            {stills.map((still, idx) => (
              <button
                key={still.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group relative aspect-[16/9] w-[240px] shrink-0 overflow-hidden rounded-[16px] border border-white/10 bg-[#121216] text-left transition-all hover:border-white/35 sm:w-[280px]"
              >
                <ArtworkFrame
                  item={still.fallbackItem}
                  variant="landscape"
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 pb-2.5 pt-8">
                  <p className="truncate text-[12px] font-medium text-white/90">{still.label}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Cast & Credits Horizontal Avatar Rail */}
        <section aria-label="演职员表" className="mt-12">
          <h3 className="font-[var(--mdn-font-display)] text-[18px] font-semibold text-white">
            导演与演职人员
          </h3>
          <div className="mdn-no-scrollbar mt-4 flex gap-3.5 overflow-x-auto pb-2">
            {[
              { name: item.director, role: '导演', isDirector: true },
              ...item.cast.map((actor) => ({ name: actor, role: '主演', isDirector: false })),
            ].map((person, idx) => (
              <div
                key={`${person.role}-${person.name}`}
                className="flex min-w-[146px] shrink-0 items-center gap-3 rounded-[18px] border border-white/10 bg-white/[0.04] px-3.5 py-3"
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[15px] font-bold text-white ring-1 ring-white/25"
                  style={{ background: AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length] }}
                  aria-hidden="true"
                >
                  {person.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium text-white">{person.name}</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      person.isDirector ? 'text-[var(--mdn-gold-light)]' : 'text-white/45'
                    }`}
                  >
                    {person.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {progress && (
            <p className="mdn-tabular mt-4 text-[12px] text-white/45">
              本地记忆进度：{formatTimecode(progress.positionSec)} / {formatTimecode(progress.durationSec)}
            </p>
          )}
        </section>

        {/* Related Recommendations Shelf */}
        {relatedItems.length > 0 && (
          <section aria-label="相关推荐" className="mt-12">
            <h3 className="font-[var(--mdn-font-display)] text-[18px] font-semibold text-white">
              更多相似精选
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {relatedItems.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectRelated?.(rel)}
                  className="group text-left"
                >
                  <div className="aspect-[3/4] overflow-hidden rounded-[16px] border border-white/10 bg-[#121216] transition-transform duration-300 group-hover:-translate-y-1">
                    <ArtworkFrame item={rel} variant="poster" className="h-full w-full" />
                  </div>
                  <p className="mt-2 truncate text-[13.5px] font-semibold text-white group-hover:text-[var(--mdn-gold-light)]">
                    {rel.title}
                  </p>
                  <p className="mdn-tabular text-[11.5px] text-white/50">
                    {KIND_LABEL[rel.kind]} · ★ {rel.rating.toFixed(1)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Stills Lightbox */}
      {lightboxIdx !== null && stills[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="剧照灯箱预览"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
          className="mdn-fade-in fixed inset-0 z-[160] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-xl sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="关闭灯箱"
            className="mdn-glass-btn fixed right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative flex w-full max-w-5xl items-center justify-center gap-3">
            {stills.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + stills.length) % stills.length)
                }
                aria-label="上一张剧照"
                className="mdn-glass-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div className="aspect-[16/9] w-full overflow-hidden rounded-[22px] border border-white/15 bg-black shadow-2xl">
              <ArtworkFrame
                item={stills[lightboxIdx]!.fallbackItem}
                variant="landscape"
                className="h-full w-full"
                priority
              />
            </div>

            {stills.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % stills.length)}
                aria-label="下一张剧照"
                className="mdn-glass-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <p className="mdn-tabular mt-4 text-[13px] text-white/75">
            {stills[lightboxIdx]!.label} · {lightboxIdx + 1} / {stills.length}
          </p>
        </div>
      )}
    </div>
  );
};
