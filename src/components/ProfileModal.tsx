import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Crown,
  Download,
  Heart,
  KeyRound,
  Laptop,
  Mail,
  Play,
  Server,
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
import { formatTimecode } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';
import { SourceLogo } from './SourceLogo';
import { LucianStatsCard } from './lucian/LucianStatsCard';
import { LucianHoldButton } from './lucian/LucianHoldButton';
import { LucianTabs } from './lucian/LucianTabs';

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
  const backupInputRef = React.useRef<HTMLInputElement>(null);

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

  const profileStats = useMemo(
    () => [
      { value: `${totalWatchMinutes}分`, label: '累计观影' },
      { value: `${watched.size}部`, label: '已看影片' },
      { value: `${favorites.size}部`, label: '我的收藏' },
      { value: `${trackingCount}部`, label: '正在追剧' },
    ],
    [totalWatchMinutes, watched.size, favorites.size, trackingCount]
  );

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
      <div className="mdn-glass-panel mdn-sheet-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px]">
        {/* Aurora Profile Header */}
        <div className="mdn-aurora relative border-b border-white/10 px-6 pb-5 pt-6 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭个人中心"
            className="mdn-glass-btn absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[24px] font-bold text-white ring-2 ring-white/30"
              style={{ background: profile.avatarColor }}
            >
              {profile.nickname.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={nickname}
                  onBlur={() =>
                    nickname.trim() && onUpdateProfile({ ...profile, nickname: nickname.trim() })
                  }
                  onChange={(e) => setNickname(e.target.value)}
                  aria-label="编辑昵称"
                  className="bg-transparent font-[var(--mdn-font-display)] text-[22px] font-bold text-white focus:border-b focus:border-[var(--mdn-gold)] focus:outline-none"
                />
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                    profile.tier === '永久 PRO'
                      ? 'border border-[var(--mdn-gold)]/55 bg-[var(--mdn-gold-soft)] text-[#F7E3A3]'
                      : profile.tier === '尊享会员'
                        ? 'bg-[var(--mdn-gold-soft)] text-[var(--mdn-gold-light)]'
                        : 'bg-white/10 text-white/75'
                  }`}
                >
                  {profile.tier !== '标准版' && <Crown className="h-3 w-3" />}
                  {profile.tier}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-white/60">
                {profile.email} · 有效期至 {profile.expireDate}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                {AVATAR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label="更换头像色调"
                    onClick={() => onUpdateProfile({ ...profile, avatarColor: swatch })}
                    className={`h-5 w-5 rounded-full transition-transform hover:scale-110 ${
                      profile.avatarColor === swatch ? 'ring-2 ring-white ring-offset-2 ring-offset-black/40' : ''
                    }`}
                    style={{ background: swatch }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Account & Membership Quick Actions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMembership('recharge');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E6C66A] to-[#C89B2D] px-3.5 text-[12px] font-bold text-[#111] transition-transform hover:scale-[1.02]"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>会员充值</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMembership('redeem');
              }}
              className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
            >
              <Ticket className="h-3.5 w-3.5 text-[var(--mdn-gold-light)]" />
              <span>兑换激活码</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth('changePwd');
              }}
              className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>修改密码</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth('bindEmail');
              }}
              className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>绑定邮箱</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth('devices');
              }}
              className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
            >
              <Laptop className="h-3.5 w-3.5" />
              <span>设备管理</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth('login');
              }}
              className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>切换账号</span>
            </button>
          </div>

          {/* 4 KPI Stats (Lucian #426 Odometer Rolling Digits) */}
          <div className="mt-6">
            <LucianStatsCard stats={profileStats} />
          </div>

          {/* Sub-tabs (Lucian #416) */}
          <div className="mt-5">
            <LucianTabs
              options={[
                { id: 'overview', label: '账户与资源' },
                { id: 'favorites', label: `收藏 (${favItems.length})` },
                { id: 'history', label: `历史 (${historyList.length})` },
              ]}
              value={tab}
              onChange={setTab}
              ariaLabel="个人中心标签"
            />
          </div>
        </div>

        {/* Body */}
        <div className="mdn-no-scrollbar overflow-y-auto p-6 sm:p-8">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-white">
                    已绑定服务器与云盘 ({sources.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSourceHub();
                    }}
                    className="mdn-glass-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px]"
                  >
                    <Server className="h-3.5 w-3.5" />
                    <span>管理接入</span>
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {sources.map((src) => (
                    <div
                      key={src.id}
                      className="flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.04] p-3"
                    >
                      <SourceLogo protocol={src.protocol} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-white">{src.name}</p>
                        <p className="truncate text-[11.5px] text-white/50">
                          {src.note ?? `${src.itemCount} 部资源`}
                        </p>
                      </div>
                      <span className="mdn-tabular text-[11.5px] text-[#5be37a]">
                        {src.latencyMs ? `${src.latencyMs}ms` : '在线'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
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
                  className="mdn-glass-btn inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium"
                >
                  <Download className="h-4 w-4" />
                  <span>导出备份</span>
                </button>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="mdn-glass-btn inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium"
                >
                  <Upload className="h-4 w-4" />
                  <span>导入恢复</span>
                </button>
                <LucianHoldButton label="长按恢复默认数据" onConfirm={onResetAll} />
              </div>
            </div>
          )}

          {tab === 'favorites' && (
            favItems.length === 0 ? (
              <div className="py-12 text-center text-white/50">
                <Heart className="mx-auto h-8 w-8 opacity-40" />
                <p className="mt-2.5 text-[14px]">还没有收藏任何影片</p>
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
                    <div className="aspect-[3/4] overflow-hidden rounded-[14px] border border-white/10">
                      <ArtworkFrame item={item} variant="poster" className="h-full w-full" />
                    </div>
                    <p className="mt-2 truncate text-[13.5px] font-semibold text-white group-hover:text-[var(--mdn-gold-light)]">
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            )
          )}

          {tab === 'history' && (
            <div className="space-y-4">
              {historyList.length > 0 && (
                <div className="flex justify-end">
                  <LucianHoldButton label="长按清空观看记录" onConfirm={onClearHistory} />
                </div>
              )}
              {historyList.length === 0 ? (
                <p className="py-10 text-center text-[14px] text-white/50">暂无观看历史</p>
              ) : (
                historyList.map(({ item, progress }) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-[16px] border border-white/10 bg-white/[0.04] p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspect(item);
                      }}
                      className="h-14 w-24 shrink-0 overflow-hidden rounded-[10px]"
                    >
                      <ArtworkFrame item={item} variant="landscape" className="h-full w-full" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-white">{item.title}</p>
                      <p className="mdn-tabular mt-0.5 text-[12px] text-white/50">
                        观看至 {formatTimecode(progress.positionSec)} / {formatTimecode(progress.durationSec)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPlay(item);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[12.5px] font-semibold text-[#111]"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>续播</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
