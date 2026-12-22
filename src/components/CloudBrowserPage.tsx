import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowLeft,
  ArrowUpZA,
  Check,
  FileCode2,
  FileText,
  Film,
  Folder,
  FolderHeart,
  LayoutGrid,
  Link2,
  List,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CLOUD_FILE_TREES, PROTOCOL_META } from '../data/sources';
import type { CloudFileNode, FolderFavorite, MediaItem, MediaSource } from '../types/media';
import { SourceLogo } from './SourceLogo';
import { LucianEmptySearch } from './lucian/LucianEmptySearch';

interface NfoDraft {
  title: string;
  year: string;
  rating: string;
  synopsis: string;
}

interface CloudBrowserPageProps {
  sources: MediaSource[];
  activeSourceId: string;
  onSelectSource: (sourceId: string) => void;
  folderFavorites: FolderFavorite[];
  onToggleFolderFavorite: (fav: Omit<FolderFavorite, 'id'>) => void;
  onRemoveFolderFavorite: (id: string) => void;
  catalog: MediaItem[];
  onInspectMedia: (item: MediaItem) => void;
  onPlayMedia: (item: MediaItem, streamUrl?: string) => void;
  onOpenSourceHub: (focusProtocol?: MediaSource['protocol']) => void;
  onNotify: (msg: string) => void;
}

export const CloudBrowserPage: React.FC<CloudBrowserPageProps> = ({
  sources,
  activeSourceId,
  onSelectSource,
  folderFavorites,
  onToggleFolderFavorite,
  onRemoveFolderFavorite,
  catalog,
  onInspectMedia,
  onPlayMedia,
  onOpenSourceHub,
  onNotify,
}) => {
  const cloudSources = useMemo(
    () => sources.filter((s) => s.category === 'cloud'),
    [sources]
  );

  const selectedCloud =
    cloudSources.find((s) => s.id === activeSourceId) ?? cloudSources[0];

  const [currentPath, setCurrentPath] = useState<string>('/');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [spinning, setSpinning] = useState(false);
  const [strmNode, setStrmNode] = useState<CloudFileNode | null>(null);
  const [strmUrlDraft, setStrmUrlDraft] = useState('');
  const [nfoNode, setNfoNode] = useState<CloudFileNode | null>(null);
  const [nfoDraft, setNfoDraft] = useState<NfoDraft>({ title: '', year: '', rating: '', synopsis: '' });
  const [nfoStore, setNfoStore] = useState<Record<string, NfoDraft>>(() => {
    try {
      const raw = window.localStorage.getItem('meridian:v2:nfo');
      return raw ? (JSON.parse(raw) as Record<string, NfoDraft>) : {};
    } catch {
      return {};
    }
  });
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('meridian:v2:nfo', JSON.stringify(nfoStore));
    } catch {
      // ignore storage errors
    }
  }, [nfoStore]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const rootNodes: CloudFileNode[] = useMemo(() => {
    if (!selectedCloud) return [];
    return CLOUD_FILE_TREES[selectedCloud.id] ?? [
      {
        id: `${selectedCloud.id}-sample-dir`,
        sourceId: selectedCloud.id,
        path: '/Movies',
        name: 'Movies',
        type: 'folder',
        modifiedAt: '刚刚',
        children: [
          {
            id: `${selectedCloud.id}-sample-1`,
            sourceId: selectedCloud.id,
            path: '/Movies/晨曦轨道.2026.2160p.DV.mkv',
            name: '晨曦轨道.2026.2160p.DV.mkv',
            type: 'video',
            size: '74.2 GB',
            sizeBytes: 79671574528,
            modifiedAt: '今天',
            resolution: '3840×2160',
            hdr: 'Dolby Vision',
            linkedMediaId: 'orbital-horizon',
          },
        ],
      },
    ];
  }, [selectedCloud]);

  const currentFolderNode = useMemo(() => {
    if (currentPath === '/') return null;
    const find = (nodes: CloudFileNode[]): CloudFileNode | null => {
      for (const node of nodes) {
        if (node.path === currentPath) return node;
        if (node.children) {
          const hit = find(node.children);
          if (hit) return hit;
        }
      }
      return null;
    };
    return find(rootNodes);
  }, [currentPath, rootNodes]);

  const visibleNodes = useMemo(() => {
    const base = currentFolderNode?.children ?? rootNodes;
    const q = search.trim().toLowerCase();
    const factor = sortDir === 'asc' ? 1 : -1;
    return base
      .filter((n) => !q || n.name.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.type === 'folder' && b.type !== 'folder') return -1;
        if (a.type !== 'folder' && b.type === 'folder') return 1;
        if (sortBy === 'size') return ((a.sizeBytes ?? 0) - (b.sizeBytes ?? 0)) * factor;
        if (sortBy === 'date') return a.modifiedAt.localeCompare(b.modifiedAt) * factor;
        return a.name.localeCompare(b.name, 'zh-CN') * factor;
      });
  }, [currentFolderNode, rootNodes, search, sortBy, sortDir]);

  const isCurrentFav = Boolean(
    selectedCloud &&
      currentPath !== '/' &&
      folderFavorites.some((f) => f.sourceId === selectedCloud.id && f.path === currentPath)
  );

  const handleRefresh = () => {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    setSpinning(true);
    refreshTimerRef.current = window.setTimeout(() => {
      setSpinning(false);
      onNotify(`已刷新「${selectedCloud?.name ?? '云盘'}」目录索引`);
      refreshTimerRef.current = null;
    }, 600);
  };

  const openStrmPreview = (node: CloudFileNode) => {
    const baseUrl = selectedCloud?.url.replace(/\/$/, '') ?? 'https://stream.local';
    setStrmNode(node);
    setStrmUrlDraft(`${baseUrl}${node.path.replace(/\.strm$/i, '.mp4')}`);
  };

  const openNfoEditor = (node: CloudFileNode) => {
    const saved = nfoStore[node.id];
    const linked = node.linkedMediaId ? catalog.find((m) => m.id === node.linkedMediaId) : undefined;
    setNfoNode(node);
    setNfoDraft(
      saved ?? {
        title: linked?.title ?? node.name.replace(/\.[^.]+$/, ''),
        year: String(linked?.year ?? 2026),
        rating: linked ? linked.rating.toFixed(1) : '8.4',
        synopsis:
          linked?.synopsis ??
          '由 Meridian NFO 引擎自动解析生成，支持编辑标题、年份、评分与剧情简介并本地保存。',
      }
    );
  };

  const handleOpenNode = (node: CloudFileNode) => {
    if (batchMode) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(node.id)) next.delete(node.id);
        else next.add(node.id);
        return next;
      });
      return;
    }
    if (node.type === 'folder') {
      setCurrentPath(node.path);
      return;
    }
    if (node.type === 'strm') {
      openStrmPreview(node);
      return;
    }
    if (node.linkedMediaId) {
      const hit = catalog.find((m) => m.id === node.linkedMediaId);
      if (hit) {
        onInspectMedia(hit);
        return;
      }
    }
    onNotify(`已识别文件：${node.name}`);
  };

  const handleBatchScrape = () => {
    if (selectedIds.size === 0) return;
    onNotify(`已为 ${selectedIds.size} 个云端文件完成 TMDB 海报与 NFO 元数据匹配`);
    setSelectedIds(new Set());
    setBatchMode(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-24 sm:px-8 sm:pt-28">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12.5px] font-medium tracking-[0.06em] text-[var(--mdn-gold-light)]">
            Cloud Mount Browser · 云盘挂载
          </p>
          <h1 className="mt-1.5 font-[var(--mdn-font-display)] text-[32px] font-bold tracking-[-0.03em] text-white sm:text-[40px]">
            云端文件与直链影库
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onOpenSourceHub('webdav')}
          className="mdn-glass-btn inline-flex h-10 w-fit items-center gap-2 rounded-full px-4 text-[13px] font-medium"
        >
          <Plus className="h-4 w-4" />
          <span>挂载新云盘 / WebDAV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[276px_1fr]">
        {/* Left Frosted Sidebar: Cloud Sources + Folder Favorites */}
        <aside className="space-y-5">
          <div className="mdn-glass-panel rounded-[24px] p-3.5">
            <p className="px-2 pb-2 text-[11.5px] font-semibold tracking-wider text-white/45">
              已挂载云盘
            </p>
            <div className="space-y-1">
              {cloudSources.map((src) => {
                const active = selectedCloud?.id === src.id;
                return (
                  <button
                    key={src.id}
                    type="button"
                    data-active={active ? 'true' : 'false'}
                    onClick={() => {
                      onSelectSource(src.id);
                      setCurrentPath('/');
                      setSelectedIds(new Set());
                    }}
                    className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[14px] px-2.5 py-2.5 text-left"
                  >
                    <SourceLogo protocol={src.protocol} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold">{src.name}</p>
                      <p className="mdn-dd-sub truncate text-[11.5px] text-white/55">
                        {PROTOCOL_META[src.protocol].label} · {src.itemCount} 项
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mdn-glass-panel rounded-[24px] p-3.5">
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-[11.5px] font-semibold tracking-wider text-white/45">
                常用目录收藏
              </span>
              <span className="mdn-tabular text-[11px] text-white/40">{folderFavorites.length}</span>
            </div>
            {folderFavorites.length === 0 ? (
              <p className="px-2 py-4 text-[12.5px] text-white/45">
                进入任意目录后点击星标即可收藏
              </p>
            ) : (
              <div className="space-y-1">
                {folderFavorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="group flex items-center gap-1 rounded-[12px] pr-1 transition-colors hover:bg-white/[0.08]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSource(fav.sourceId);
                        setCurrentPath(fav.path);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left"
                    >
                      <FolderHeart className="h-4 w-4 shrink-0 text-[var(--mdn-gold-light)]" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-white/90">{fav.name}</p>
                        <p className="truncate text-[11px] text-white/45">{fav.path}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFolderFavorite(fav.id)}
                      aria-label={`移除收藏 ${fav.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white/35 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Main File Browser Panel */}
        <section className="mdn-glass-panel min-h-[520px] overflow-hidden rounded-[24px] p-4 sm:p-6">
          {/* Breadcrumb + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex min-w-0 items-center gap-2">
              {currentPath !== '/' && (
                <button
                  type="button"
                  onClick={() => setCurrentPath('/')}
                  aria-label="返回根目录"
                  className="mdn-glass-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <div className="flex min-w-0 items-center gap-1.5 text-[14px]">
                <button
                  type="button"
                  onClick={() => setCurrentPath('/')}
                  className="shrink-0 font-semibold text-white hover:text-[var(--mdn-gold-light)]"
                >
                  {selectedCloud?.name ?? '云盘'}
                </button>
                {currentPath !== '/' && (
                  <>
                    <span className="text-white/35">/</span>
                    <span className="truncate font-medium text-[var(--mdn-gold-light)]">
                      {currentPath.replace(/^\//, '')}
                    </span>
                  </>
                )}
              </div>
              <span className="mdn-tabular shrink-0 rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11.5px] text-white/60">
                {visibleNodes.length} 项
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentPath !== '/' && selectedCloud && (
                <button
                  type="button"
                  onClick={() =>
                    onToggleFolderFavorite({
                      sourceId: selectedCloud.id,
                      name: currentFolderNode?.name ?? currentPath,
                      path: currentPath,
                    })
                  }
                  className={`mdn-glass-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium ${
                    isCurrentFav ? '!border-[var(--mdn-gold)]/60 !text-[var(--mdn-gold-light)]' : ''
                  }`}
                >
                  <FolderHeart className="h-3.5 w-3.5" />
                  <span>{isCurrentFav ? '已收藏目录' : '收藏目录'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRefresh}
                aria-label="刷新目录"
                className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${spinning ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Search, Sort, Batch Scrape & View Mode Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索当前目录…"
                className="h-9 w-full rounded-full border border-white/12 bg-black/30 pl-9 pr-3 text-[13px] text-white placeholder:text-white/40 focus:border-white/35 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBatchMode((b) => !b);
                  setSelectedIds(new Set());
                }}
                className={`mdn-glass-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium ${
                  batchMode ? '!bg-white/95 !text-[#111]' : ''
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{batchMode ? '退出批量匹配' : '批量刮削匹配'}</span>
              </button>

              <select
                aria-label="文件排序"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'size' | 'date')}
                className="mdn-glass h-9 rounded-full px-3 text-[12.5px] text-white focus:outline-none"
              >
                <option value="name" className="bg-[#141213]">按名称</option>
                <option value="size" className="bg-[#141213]">按大小</option>
                <option value="date" className="bg-[#141213]">按修改时间</option>
              </select>

              <button
                type="button"
                onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                title={sortDir === 'asc' ? '当前升序，点击切换降序' : '当前降序，点击切换升序'}
                aria-label={sortDir === 'asc' ? '切换为降序' : '切换为升序'}
                className="mdn-glass-btn inline-flex h-9 items-center gap-1 rounded-full px-3 text-[12px] font-medium"
              >
                {sortDir === 'asc' ? (
                  <ArrowDownAZ className="h-3.5 w-3.5" />
                ) : (
                  <ArrowUpZA className="h-3.5 w-3.5" />
                )}
                <span>{sortDir === 'asc' ? '升序' : '降序'}</span>
              </button>

              <div className="mdn-glass inline-flex rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="列表"
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    viewMode === 'list' ? 'bg-white/95 text-[#1a1a1a]' : 'text-white/65'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="网格"
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    viewMode === 'grid' ? 'bg-white/95 text-[#1a1a1a]' : 'text-white/65'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Batch action bar */}
          {batchMode && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--mdn-gold)]/35 bg-[var(--mdn-gold-soft)] px-4 py-2.5 text-[13px]">
              <span className="text-white/90">
                已选中 <strong className="mdn-tabular">{selectedIds.size}</strong> 项云端资源 · 准备匹配 TMDB 海报与元数据
              </span>
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={handleBatchScrape}
                className="rounded-full bg-[var(--mdn-gold)] px-4 py-1.5 text-[12.5px] font-semibold text-[#111] transition-opacity disabled:opacity-40"
              >
                执行刮削匹配
              </button>
            </div>
          )}

          {/* File entries */}
          {visibleNodes.length === 0 ? (
            <div className="mt-6">
              <LucianEmptySearch
                title={search.trim() ? `未找到「${search.trim()}」` : '当前目录为空'}
                subtitle={search.trim() ? '试试清空搜索关键词或返回上一级目录' : '暂无可显示的文件或文件夹'}
                suggestions={
                  search.trim()
                    ? [
                        {
                          key: 'clear-search',
                          filterLabel: `搜索: ${search.trim()}`,
                          resultCount: (currentFolderNode?.children ?? rootNodes).length,
                          onRemove: () => setSearch(''),
                        },
                      ]
                    : []
                }
                onResetAll={currentPath !== '/' ? () => { setSearch(''); setCurrentPath('/'); } : undefined}
                resetLabel="返回云盘根目录"
              />
            </div>
          ) : viewMode === 'list' ? (
            <div className="mt-5 divide-y divide-white/[0.06]">
              {visibleNodes.map((node) => {
                const isSelected = selectedIds.has(node.id);
                const linkedMedia = node.linkedMediaId
                  ? catalog.find((m) => m.id === node.linkedMediaId)
                  : undefined;

                return (
                  <div
                    key={node.id}
                    className={`group flex items-center gap-3.5 rounded-[14px] px-3 py-3 transition-colors hover:bg-white/[0.06] ${
                      isSelected ? 'bg-[var(--mdn-gold-soft)]' : ''
                    }`}
                  >
                    {batchMode && (
                      <button
                        type="button"
                        onClick={() => handleOpenNode(node)}
                        aria-label={`选择 ${node.name}`}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isSelected
                            ? 'border-[var(--mdn-gold)] bg-[var(--mdn-gold)] text-[#111]'
                            : 'border-white/30'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenNode(node)}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${
                          node.type === 'folder'
                            ? 'bg-amber-400/15 text-amber-300'
                            : node.type === 'strm'
                              ? 'bg-sky-400/15 text-sky-300'
                              : node.type === 'subtitle'
                                ? 'bg-purple-400/15 text-purple-300'
                                : 'bg-emerald-400/15 text-emerald-300'
                        }`}
                      >
                        {node.type === 'folder' ? (
                          <Folder className="h-5 w-5" />
                        ) : node.type === 'strm' ? (
                          <Link2 className="h-4.5 w-4.5" />
                        ) : node.type === 'subtitle' ? (
                          <FileText className="h-4.5 w-4.5" />
                        ) : (
                          <Film className="h-4.5 w-4.5" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium text-white group-hover:text-[var(--mdn-gold-light)]">
                          {node.name}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-white/48">
                          <span>{node.modifiedAt}</span>
                          {node.resolution && (
                            <>
                              <span>·</span>
                              <span className="mdn-tabular">{node.resolution}</span>
                            </>
                          )}
                          {node.hdr && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--mdn-gold-light)]/90">{node.hdr}</span>
                            </>
                          )}
                          {node.size && (
                            <>
                              <span>·</span>
                              <span className="mdn-tabular">{node.size}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </button>

                    {!batchMode && (node.type === 'video' || node.type === 'strm') && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openNfoEditor(node)}
                          title="预览 / 编辑 NFO 元数据"
                          aria-label={`编辑 ${node.name} 的 NFO`}
                          className="mdn-glass-btn inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium"
                        >
                          <FileCode2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">NFO</span>
                        </button>
                        {node.type === 'strm' && (
                          <button
                            type="button"
                            onClick={() => openStrmPreview(node)}
                            className="mdn-glass-btn inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-sky-200"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            <span>STRM</span>
                          </button>
                        )}
                        {linkedMedia && (
                          <button
                            type="button"
                            onClick={() => onPlayMedia(linkedMedia)}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3 text-[12px] font-semibold text-[#111] transition-transform hover:scale-105"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>直链播放</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {visibleNodes.map((node) => {
                const isSelected = selectedIds.has(node.id);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => handleOpenNode(node)}
                    className={`group flex flex-col items-start rounded-[18px] border p-4 text-left transition-all hover:bg-white/[0.08] ${
                      isSelected
                        ? 'border-[var(--mdn-gold)] bg-[var(--mdn-gold-soft)]'
                        : 'border-white/[0.08] bg-white/[0.03]'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-[14px] ${
                        node.type === 'folder'
                          ? 'bg-amber-400/15 text-amber-300'
                          : node.type === 'strm'
                            ? 'bg-sky-400/15 text-sky-300'
                            : 'bg-emerald-400/15 text-emerald-300'
                      }`}
                    >
                      {node.type === 'folder' ? (
                        <Folder className="h-5 w-5" />
                      ) : node.type === 'strm' ? (
                        <Link2 className="h-5 w-5" />
                      ) : (
                        <Film className="h-5 w-5" />
                      )}
                    </span>
                    <p className="mt-3 line-clamp-2 w-full text-[13.5px] font-medium text-white group-hover:text-[var(--mdn-gold-light)]">
                      {node.name}
                    </p>
                    <p className="mdn-tabular mt-1.5 text-[11.5px] text-white/48">
                      {node.size ?? `${node.children?.length ?? 0} 项`}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* .strm Stream URL Preview & Quick Play Modal */}
      {strmNode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="STRM 直链预览"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStrmNode(null);
          }}
          className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
        >
          <div className="mdn-glass-panel mdn-sheet-in w-full max-w-lg rounded-[24px] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11.5px] font-medium text-sky-300">.STRM 直链解析预览</p>
                <h3 className="mt-1 break-all text-[17px] font-semibold text-white">
                  {strmNode.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStrmNode(null)}
                aria-label="关闭"
                className="mdn-glass-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-4 block text-[12px] text-white/60">
              目标直链 URL（可替换为真实 MP4 / WebM 地址试播）
              <textarea
                rows={3}
                value={strmUrlDraft}
                onChange={(e) => setStrmUrlDraft(e.target.value)}
                className="mdn-tabular mt-1.5 w-full rounded-[14px] border border-white/15 bg-black/45 p-3 text-[12.5px] text-sky-100 focus:border-[var(--mdn-gold)] focus:outline-none"
              />
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStrmNode(null)}
                className="mdn-glass-btn rounded-full px-4 py-2 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const target =
                    (strmNode.linkedMediaId &&
                      catalog.find((m) => m.id === strmNode.linkedMediaId)) ||
                    catalog[0];
                  if (target) {
                    onPlayMedia(target, strmUrlDraft.trim() || undefined);
                  }
                  setStrmNode(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-5 py-2 text-[12.5px] font-semibold text-[#111]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>立即直链播放</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NFO Metadata Preview / Edit Modal */}
      {nfoNode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="NFO 元数据编辑"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNfoNode(null);
          }}
          className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setNfoStore((prev) => ({ ...prev, [nfoNode.id]: nfoDraft }));
              onNotify(`已保存 ${nfoNode.name} 的本地 NFO 元数据`);
              setNfoNode(null);
            }}
            className="mdn-glass-panel mdn-sheet-in w-full max-w-lg rounded-[24px] p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11.5px] font-medium text-[var(--mdn-gold-light)]">
                  NFO 元数据预览与本地编辑
                </p>
                <h3 className="mt-1 break-all text-[16.5px] font-semibold text-white">
                  {nfoNode.name.replace(/\.[^.]+$/, '.nfo')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNfoNode(null)}
                aria-label="关闭"
                className="mdn-glass-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-[12px] text-white/65">
                影片标题
                <input
                  type="text"
                  value={nfoDraft.title}
                  onChange={(e) => setNfoDraft((d) => ({ ...d, title: e.target.value }))}
                  className="mt-1 h-9 w-full rounded-[12px] border border-white/15 bg-black/45 px-3 text-[13px] text-white focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[12px] text-white/65">
                  年份
                  <input
                    type="text"
                    value={nfoDraft.year}
                    onChange={(e) => setNfoDraft((d) => ({ ...d, year: e.target.value }))}
                    className="mdn-tabular mt-1 h-9 w-full rounded-[12px] border border-white/15 bg-black/45 px-3 text-[13px] text-white focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                </label>
                <label className="block text-[12px] text-white/65">
                  评分
                  <input
                    type="text"
                    value={nfoDraft.rating}
                    onChange={(e) => setNfoDraft((d) => ({ ...d, rating: e.target.value }))}
                    className="mdn-tabular mt-1 h-9 w-full rounded-[12px] border border-white/15 bg-black/45 px-3 text-[13px] text-white focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                </label>
              </div>
              <label className="block text-[12px] text-white/65">
                剧情简介
                <textarea
                  rows={3}
                  value={nfoDraft.synopsis}
                  onChange={(e) => setNfoDraft((d) => ({ ...d, synopsis: e.target.value }))}
                  className="mt-1 w-full rounded-[12px] border border-white/15 bg-black/45 p-3 text-[12.5px] leading-relaxed text-white focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNfoNode(null)}
                className="mdn-glass-btn rounded-full px-4 py-2 text-[12.5px]"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-full bg-[var(--mdn-gold)] px-5 py-2 text-[12.5px] font-semibold text-[#111]"
              >
                保存 NFO
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
