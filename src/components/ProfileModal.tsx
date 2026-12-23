import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  Crown,
  Download,
  Heart,
  KeyRound,
  Laptop,
  Mail,
  Palette,
  Play,
  Ticket,
  Upload,
  X,
} from 'lucide-react';
import { AVATAR_SWATCHES } from '../data/membership';
import type {
  AuthMode,
  MediaItem,
  MediaSource,
  MembershipTab,
  UserProfile,
  WatchProgress,
} from '../types/media';
import { formatTimecode, progressPercent } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';
import { SourceLogo } from './SourceLogo';
import { LucianHoldButton } from './lucian/LucianHoldButton';

interface ProfileModalProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  sources: MediaSource[];
  catalog: MediaItem[];
  favorites: Set<string>;
  watched: Set<string>;
  progressMap: Record<string, WatchProgress>;
  trackingCount: number;
  totalWatchMinutes: number;
  onClose: () => void;
  onOpenSourceHub: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onOpenMembership: (tab: MembershipTab) => void;
  onInspect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onClearHistory: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetAll: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onUpdateProfile,
  sources,
  catalog,
  favorites,
  watched,
  progressMap,
  trackingCount,
  totalWatchMinutes,
  onClose,
  onOpenSourceHub,
  onOpenAuth,
  onOpenMembership,
  onInspect,
  onPlay,
  onClearHistory,
  onExportBackup,
  onImportBackup,
  onResetAll,
}) => {
  const [tab, setTab] = useState<'overview' | 'favorites' | 'history'>('overview');
  const [nickname, setNickname] = useState(profile.nickname);
  const [editingAvatar, setEditingAvatar] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNickname(profile.nickname);
  }, [profile.nickname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const favItems = catalog.filter((m) => favorites.has(m.id));
  const historyList = Object.values(progressMap)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((p) => ({ progress: p, item: catalog.find((m) => m.id === p.itemId) }))
    .filter((x): x is { progress: WatchProgress; item: MediaItem } => Boolean(x.item));

  const tabs: Array<{ id: 'overview' | 'favorites' | 'history'; label: string; count?: number }> = [
    { id: 'overview', label: '概览' },
    { id: 'favorites', label: '收藏', count: favItems.length },
    { id: 'history', label: '历史', count: historyList.length },
  ];

  const isPro = profile.tier !== '标准版';

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="个人中心"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-sheet-in relative flex max-h-[90vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#111113] shadow-[0_28px_80px_rgba(0,0,0,0.68)]">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭个人中心"
          className="absolute right-5 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Quiet Obsidian Profile Header */}
        <div className="px-6 pt-7 sm:px-8 sm:pt-8">
          <div className="flex flex-col gap-5 pr-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <button
                type="button"
                onClick={() => setEditingAvatar((v) => !v)}
                aria-label="更换头像色调"
                title="点击更换头像色"
                className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[22px] font-semibold text-white transition-transform hover:scale-[1.04]"
                style={{ background: profile.avatarColor }}
              >
                {profile.nickname.slice(0, 1).toUpperCase()}
                <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1c1c1f] text-white/70 ring-2 ring-[#111113] transition-colors group-hover:text-white">
                  <Palette className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={nickname}
                    onBlur={() =>
                      nickname.trim() &&
                      nickname.trim() !== profile.nickname &&
                      onUpdateProfile({ ...profile, nickname: nickname.trim() })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                    onChange={(e) => setNickname(e.target.value)}
                    aria-label="编辑昵称"
                    className="w-40 max-w-full border-b border-transparent bg-transparent font-[var(--mdn-font-display)] text-[21px] font-semibold tracking-[-0.02em] text-white transition-colors hover:border-white/20 focus:border-white/50 focus:outline-none sm:w-48"
                  />
                  <span
                    className={`inline-flex items-center gap-1 text-[11.5px] font-medium ${
                      isPro ? 'text-[var(--mdn-gold-light)]' : 'text-white/45'
                    }`}
                  >
                    {isPro && <Crown className="h-3 w-3" aria-hidden="true" />}
                    <span>{profile.tier}</span>
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12.5px] text-white/45">
                  {profile.email} · 到期 {profile.expireDate}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white/[0.06] px-3.5 text-[12.5px] font-medium text-white/82 transition-colors hover:bg-white/[0.11] hover:text-white"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>切换账号</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMembership('recharge');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white px-3.5 text-[12.5px] font-semibold text-[#111] transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>会员中心</span>
              </button>
            </div>
          </div>

          {/* Expandable Avatar Color Picker */}
          {editingAvatar && (
            <div className="mt-4 flex items-center gap-2.5 border-t border-white/[0.06] pt-3.5">
              <span className="text-[12px] text-white/45">头像色</span>
              <div className="flex items-center gap-2">
                {AVATAR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label="选择头像色调"
                    onClick={() => {
                      onUpdateProfile({ ...profile, avatarColor: swatch });
                      setEditingAvatar(false);
                    }}
                    className={`h-5.5 w-5.5 rounded-full transition-transform hover:scale-110 ${
                      profile.avatarColor === swatch
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111113]'
                        : 'opacity-80'
                    }`}
                    style={{ background: swatch }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Clean Unboxed Stats Row */}
          <div className="mt-6 grid grid-cols-4 gap-4 border-y border-white/[0.06] py-4">
            <div>
              <p className="mdn-tabular font-[var(--mdn-font-display)] text-[20px] font-semibold text-white">
                {totalWatchMinutes}
                <span className="ml-0.5 text-[12px] font-normal text-white/45">分</span>
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/42">累计观影</p>
            </div>
            <div>
              <p className="mdn-tabular font-[var(--mdn-font-display)] text-[20px] font-semibold text-white">
                {watched.size}
                <span className="ml-0.5 text-[12px] font-normal text-white/45">部</span>
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/42">已看</p>
            </div>
            <div>
              <p className="mdn-tabular font-[var(--mdn-font-display)] text-[20px] font-semibold text-white">
                {favorites.size}
                <span className="ml-0.5 text-[12px] font-normal text-white/45">部</span>
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/42">收藏</p>
            </div>
            <div>
              <p className="mdn-tabular font-[var(--mdn-font-display)] text-[20px] font-semibold text-white">
                {trackingCount}
                <span className="ml-0.5 text-[12px] font-normal text-white/45">部</span>
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/42">追剧</p>
            </div>
          </div>

          {/* Minimal Underline Tabs */}
          <div
            className="mt-1 flex items-center gap-6 border-b border-white/[0.08]"
            role="tablist"
            aria-label="个人中心标签"
          >
            {tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`relative flex items-center gap-1.5 py-3 text-[13px] font-medium transition-colors ${
                    active ? 'text-white' : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="mdn-tabular text-[11.5px] text-white/38">{item.count}</span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-white"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="mdn-no-scrollbar flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {tab === 'overview' && (
            <div className="space-y-8">
              {/* Account & Security Clean List */}
              <div>
                <h3 className="mb-2 text-[12px] font-medium tracking-[0.02em] text-white/42">
                  账户与会员
                </h3>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMembership('redeem');
                    }}
                    className="group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"
                  >
                    <Ticket className="h-4 w-4 shrink-0 text-white/55 group-hover:text-white" />
                    <span className="flex-1 text-[13.5px] text-white/88 group-hover:text-white">
                      兑换激活码
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-white/25 group-hover:text-white/60" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('changePwd');
                    }}
                    className="group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"
                  >
                    <KeyRound className="h-4 w-4 shrink-0 text-white/55 group-hover:text-white" />
                    <span className="flex-1 text-[13.5px] text-white/88 group-hover:text-white">
                      修改密码
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-white/25 group-hover:text-white/60" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('bindEmail');
                    }}
                    className="group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-white/55 group-hover:text-white" />
                    <span className="flex-1 text-[13.5px] text-white/88 group-hover:text-white">
                      绑定邮箱
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-white/25 group-hover:text-white/60" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('devices');
                    }}
                    className="group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"
                  >
                    <Laptop className="h-4 w-4 shrink-0 text-white/55 group-hover:text-white" />
                    <span className="flex-1 text-[13.5px] text-white/88 group-hover:text-white">
                      设备管理
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-white/25 group-hover:text-white/60" />
                  </button>
                </div>
              </div>

              {/* Media Sources */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[12px] font-medium tracking-[0.02em] text-white/42">
                    媒体源 · {sources.length}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSourceHub();
                    }}
                    className="inline-flex items-center gap-0.5 text-[12px] text-white/55 transition-colors hover:text-white"
                  >
                    <span>管理</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {sources.map((src) => (
                    <div
                      key={src.id}
                      className="flex items-center gap-3 rounded-[10px] bg-white/[0.03] px-3 py-2.5"
                    >
                      <SourceLogo protocol={src.protocol} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-white/90">{src.name}</p>
                        <p className="truncate text-[11.5px] text-white/42">
                          {src.itemCount} 部资源
                        </p>
                      </div>
                      <span className="mdn-tabular text-[11.5px] text-white/42">
                        {src.latencyMs ? `${src.latencyMs}ms` : '在线'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Data Backup & Reset */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5">
                <div className="flex items-center gap-2">
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportBackup(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white/[0.06] px-3.5 text-[12.5px] font-medium text-white/82 transition-colors hover:bg-white/[0.11] hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>导出备份</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white/[0.06] px-3.5 text-[12.5px] font-medium text-white/82 transition-colors hover:bg-white/[0.11] hover:text-white"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>导入恢复</span>
                  </button>
                </div>
                <LucianHoldButton label="长按重置默认数据" onConfirm={onResetAll} />
              </div>
            </div>
          )}

          {tab === 'favorites' &&
            (favItems.length === 0 ? (
              <div className="py-16 text-center text-white/42">
                <Heart className="mx-auto h-7 w-7 opacity-35" />
                <p className="mt-2.5 text-[13.5px]">还没有收藏影片</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {favItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspect(item);
                    }}
                    className="group text-left"
                  >
                    <div className="aspect-[3/4] overflow-hidden rounded-[10px] bg-[#1a1a1d]">
                      <ArtworkFrame
                        item={item}
                        variant="poster"
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                    <p className="mt-2 truncate text-[13px] font-medium text-white/88 group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="mdn-tabular mt-0.5 text-[11.5px] text-white/42">
                      {item.year} · {item.rating.toFixed(1)}
                    </p>
                  </button>
                ))}
              </div>
            ))}

          {tab === 'history' && (
            <div>
              {historyList.length > 0 && (
                <div className="mb-3 flex justify-end">
                  <LucianHoldButton label="长按清空记录" onConfirm={onClearHistory} />
                </div>
              )}
              {historyList.length === 0 ? (
                <p className="py-16 text-center text-[13.5px] text-white/42">暂无观看历史</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {historyList.map(({ item, progress }) => {
                    const pct = progressPercent(progress.positionSec, progress.durationSec);
                    return (
                      <div key={item.id} className="flex items-center gap-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspect(item);
                          }}
                          className="relative h-14 w-24 shrink-0 overflow-hidden rounded-[8px] bg-[#1a1a1d]"
                        >
                          <ArtworkFrame item={item} variant="landscape" className="h-full w-full" />
                          {pct > 1 && (
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/20">
                              <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                            </div>
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-medium text-white/92">
                            {item.title}
                          </p>
                          <p className="mdn-tabular mt-0.5 text-[12px] text-white/45">
                            {formatTimecode(progress.positionSec)} / {formatTimecode(progress.durationSec)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onPlay(item);
                          }}
                          className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-[10px] bg-white px-3.5 text-[12.5px] font-semibold text-[#111] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>续播</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
