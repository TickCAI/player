import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarHeart,
  ChevronDown,
  Compass,
  Crown,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Minus,
  PlayCircle,
  Plus,
  Server,
  Settings,
  User,
  X,
} from 'lucide-react';
import { LucianBellMenu } from './lucian/LucianBellMenu';
import { LucianCommandK } from './lucian/LucianCommandK';
import { PROTOCOL_META } from '../data/sources';
import type {
  AppPage,
  AuthMode,
  HomeViewMode,
  MediaSource,
  MembershipTab,
  NotificationItem,
  UserProfile,
} from '../types/media';
import { SourceLogo } from './SourceLogo';

interface TopBarProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  homeViewMode: HomeViewMode;
  onChangeHomeView: (mode: HomeViewMode) => void;
  sources: MediaSource[];
  activeSourceId: string;
  onSelectSource: (sourceId: string) => void;
  showServerUrls: boolean;
  onToggleShowUrls: () => void;
  onOpenSourceHub: (focusProtocol?: MediaSource['protocol']) => void;
  onOpenSearch: () => void;
  onOpenTracking: () => void;
  trackingCount: number;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenNotificationMedia: (mediaId: string) => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onOpenMembership: (tab: MembershipTab) => void;
  profile: UserProfile;
  totalWatchMinutes: number;
  favoriteCount: number;
  scrolled: boolean;
  isFullscreen?: boolean;
  onMinimizeWindow?: () => void;
  onToggleFullscreenWindow?: () => void;
  onCloseWindow?: () => void;
}

const CENTER_NAV: Array<{ id: AppPage; label: string }> = [
  { id: 'home', label: '首页' },
  { id: 'library', label: '放映厅' },
  { id: 'cloud', label: '云盘' },
  { id: 'music', label: '音乐' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  onSelectPage,
  homeViewMode,
  onChangeHomeView,
  sources,
  activeSourceId,
  onSelectSource,
  showServerUrls,
  onToggleShowUrls,
  onOpenSourceHub,
  onOpenSearch,
  onOpenTracking,
  trackingCount,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onOpenNotificationMedia,
  onOpenSettings,
  onOpenProfile,
  onOpenAuth,
  onOpenMembership,
  profile,
  totalWatchMinutes,
  favoriteCount,
  scrolled,
  isFullscreen = false,
  onMinimizeWindow,
  onToggleFullscreenWindow,
  onCloseWindow,
}) => {
  const [openMenu, setOpenMenu] = useState<'none' | 'source' | 'view' | 'bell' | 'user'>('none');
  const containerRef = useRef<HTMLDivElement>(null);

  const activeSource = sources.find((s) => s.id === activeSourceId) ?? sources[0];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const serverSources = sources.filter((s) => s.category === 'server');
  const cloudSources = sources.filter((s) => s.category === 'cloud');

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu('none');
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const statusColor = (status: MediaSource['status']) => {
    if (status === 'online') return '#30D158';
    if (status === 'syncing') return '#FF9F0A';
    return '#FF453A';
  };

  return (
    <header
      ref={containerRef}
      className={`fixed inset-x-0 top-0 z-[var(--mdn-z-nav)] flex h-[74px] items-center justify-between gap-2 px-3.5 transition-all duration-300 sm:gap-3 sm:px-7 ${
        scrolled
          ? 'bg-gradient-to-b from-black/82 via-black/48 to-transparent'
          : 'bg-gradient-to-b from-black/62 via-black/22 to-transparent'
      }`}
    >
      {/* Left Cluster: Server/Source Switcher + Home View Mode Switcher */}
      <div className="relative flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'source' ? 'none' : 'source'))}
          aria-haspopup="menu"
          aria-expanded={openMenu === 'source'}
          className="mdn-glass-btn inline-flex h-[40px] max-w-[148px] items-center gap-2 rounded-full pl-1.5 pr-3 text-[13px] font-medium sm:max-w-[196px]"
        >
          {activeSource ? (
            <SourceLogo protocol={activeSource.protocol} size="sm" />
          ) : (
            <Server className="ml-1.5 h-4 w-4" />
          )}
          <span className="truncate">{activeSource ? activeSource.name : '未连接'}</span>
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor: activeSource ? statusColor(activeSource.status) : '#FF453A',
              boxShadow: activeSource ? `0 0 8px ${statusColor(activeSource.status)}99` : 'none',
            }}
            aria-hidden="true"
          />
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
              openMenu === 'source' ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {/* Home View Switcher: 在看 / 发现 */}
        {activePage === 'home' && (
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'view' ? 'none' : 'view'))}
              aria-haspopup="menu"
              aria-expanded={openMenu === 'view'}
              className="mdn-glass-btn inline-flex h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium"
            >
              {homeViewMode === 'mine' ? (
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Compass className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{homeViewMode === 'mine' ? '在看' : '发现'}</span>
            </button>

            {openMenu === 'view' && (
              <div
                role="menu"
                aria-label="切换首页视图"
                className="mdn-glass-dropdown mdn-sheet-in absolute left-0 top-[48px] z-50 w-40 rounded-[20px] p-1.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  data-active={homeViewMode === 'mine' ? 'true' : 'false'}
                  onClick={() => {
                    onChangeHomeView('mine');
                    setOpenMenu('none');
                  }}
                  className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2 text-[13.5px] font-medium"
                >
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  <span>在看</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-active={homeViewMode === 'discover' ? 'true' : 'false'}
                  onClick={() => {
                    onChangeHomeView('discover');
                    setOpenMenu('none');
                  }}
                  className="mdn-dd-item mt-1 flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2 text-[13.5px] font-medium"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>发现</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Source Switcher Dropdown Panel */}
        {openMenu === 'source' && (
          <div
            role="menu"
            aria-label="我的资源"
            className="mdn-glass-dropdown mdn-sheet-in absolute left-0 top-[48px] z-50 w-[332px] max-w-[calc(100vw-32px)] overflow-hidden rounded-[22px] p-3"
          >
            <div className="mb-2.5 flex items-center justify-between px-1.5">
              <span className="text-[13px] font-semibold text-white/95">我的资源</span>
              <button
                type="button"
                onClick={onToggleShowUrls}
                aria-pressed={showServerUrls}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] text-white/80 transition-colors hover:bg-white/95 hover:text-[#1a1a1a]"
              >
                {showServerUrls ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>地址</span>
              </button>
            </div>

            <div className="mdn-no-scrollbar max-h-[460px] space-y-2.5 overflow-y-auto pr-0.5">
              <div>
                <p className="mb-1 px-2 text-[11px] font-medium tracking-wider text-white/45">
                  媒体服务器
                </p>
                <div className="space-y-1">
                  {serverSources.map((src) => {
                    const isActive = src.id === activeSourceId;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        data-active={isActive ? 'true' : 'false'}
                        onClick={() => {
                          onSelectSource(src.id);
                          setOpenMenu('none');
                        }}
                        className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left"
                      >
                        <SourceLogo protocol={src.protocol} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-semibold">{src.name}</span>
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: statusColor(src.status) }}
                            />
                          </div>
                          <p className="mdn-dd-sub truncate text-[11.5px] text-white/55">
                            {showServerUrls
                              ? src.url
                              : src.name.toLowerCase() === PROTOCOL_META[src.protocol].label.toLowerCase()
                                ? `${src.itemCount} 部`
                                : `${PROTOCOL_META[src.protocol].label} · ${src.itemCount} 部`}
                          </p>
                        </div>
                        <span className="mdn-dd-sub mdn-tabular shrink-0 text-[11px] text-white/45">
                          {src.latencyMs ? `${src.latencyMs}ms` : src.lastSync}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/10 pt-2">
                <p className="mb-1 px-2 text-[11px] font-medium tracking-wider text-white/45">
                  云盘挂载
                </p>
                <div className="space-y-1">
                  {cloudSources.map((src) => {
                    const isActive = src.id === activeSourceId;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        data-active={isActive ? 'true' : 'false'}
                        onClick={() => {
                          onSelectSource(src.id);
                          onSelectPage('cloud');
                          setOpenMenu('none');
                        }}
                        className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left"
                      >
                        <SourceLogo protocol={src.protocol} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-semibold">{src.name}</span>
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: statusColor(src.status) }}
                            />
                          </div>
                          <p className="mdn-dd-sub truncate text-[11.5px] text-white/55">
                            {showServerUrls
                              ? src.url
                              : src.name.toLowerCase() === PROTOCOL_META[src.protocol].label.toLowerCase()
                                ? `${src.itemCount} 项`
                                : `${PROTOCOL_META[src.protocol].label} · ${src.itemCount} 项`}
                          </p>
                        </div>
                        <span className="mdn-dd-sub shrink-0 text-[11px] text-white/45">
                          {src.lastSync}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpenMenu('none');
                onOpenSourceHub();
              }}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-[14px] border border-white/12 bg-white/[0.08] py-2.5 text-[13px] font-medium text-white transition-all hover:bg-white/95 hover:text-[#1a1a1a]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>添加媒体源</span>
            </button>
          </div>
        )}
      </div>

      {/* Center Cluster: Floating Liquid Glass Segmented Pill Navigation */}
      <nav
        aria-label="主导航"
        className="mdn-glass mdn-segmented hidden items-center gap-0.5 rounded-full p-1 lg:flex"
      >
        {CENTER_NAV.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-active={isActive ? 'true' : 'false'}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectPage(item.id)}
              className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full px-5 text-[14px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-[var(--mdn-glass-hi-bg)] text-[var(--mdn-glass-hi-ink)] shadow-[var(--mdn-shadow-pill)]'
                  : 'text-white/90 hover:bg-white/95 hover:text-[#1a1a1a]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Right Cluster: Search Glass Pill + Userbar Utility Pill + Avatar */}
      <div className="relative flex shrink-0 items-center gap-2">
        <LucianCommandK label="搜索" onTrigger={onOpenSearch} />

        {/* Expandable-feel Liquid Glass Utility Pill: 追剧 / 通知 / 设置 */}
        <div
          role="group"
          aria-label="快捷工具栏"
          className="mdn-glass hidden items-center gap-0.5 rounded-full p-1 sm:flex"
        >
          <button
            type="button"
            onClick={onOpenTracking}
            title="追剧日历"
            aria-label="追剧日历"
            className="relative flex h-[32px] w-[32px] items-center justify-center rounded-full text-white/90 transition-all hover:bg-white/95 hover:text-[#1a1a1a]"
          >
            <CalendarHeart className="h-[16px] w-[16px]" aria-hidden="true" />
            {trackingCount > 0 && (
              <span className="mdn-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--mdn-gold)] px-1 text-[9.5px] font-bold text-[#111]">
                {trackingCount}
              </span>
            )}
          </button>

          <LucianBellMenu
            open={openMenu === 'bell'}
            onToggle={() => setOpenMenu((m) => (m === 'bell' ? 'none' : 'bell'))}
            onClose={() => setOpenMenu('none')}
            notifications={notifications}
            onMarkRead={onMarkRead}
            onMarkAllRead={onMarkAllRead}
            onOpenMedia={onOpenNotificationMedia}
          />

          <button
            type="button"
            onClick={onOpenSettings}
            title="播放器与界面设置"
            aria-label="设置"
            className="flex h-[32px] w-[32px] items-center justify-center rounded-full text-white/90 transition-all hover:bg-white/95 hover:text-[#1a1a1a]"
          >
            <Settings className="h-[16px] w-[16px]" aria-hidden="true" />
          </button>
        </div>

        {/* User Avatar */}
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'user' ? 'none' : 'user'))}
          aria-label="个人账户菜单"
          aria-expanded={openMenu === 'user'}
          className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-white/25 text-[14px] font-bold text-white shadow-[0_6px_16px_rgba(0,0,0,0.3)] transition-transform duration-200 hover:scale-105 hover:ring-2 hover:ring-white/80"
          style={{ background: profile.avatarColor }}
        >
          <span>{profile.nickname.slice(0, 1).toUpperCase()}</span>
          {unreadCount > 0 && (
            <span
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#FF3B30] ring-2 ring-black/70 sm:hidden"
              aria-hidden="true"
            />
          )}
        </button>

        {/* Window Controls: Minimize / Maximize / Close */}
        {(onMinimizeWindow || onToggleFullscreenWindow || onCloseWindow) && (
          <div className="hidden items-center sm:flex">
            <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/15" />
            <div
              role="group"
              aria-label="窗口控制"
              className="mdn-glass flex h-[40px] items-center gap-0.5 rounded-full p-1"
            >
              {onMinimizeWindow && (
                <button
                  type="button"
                  onClick={onMinimizeWindow}
                  title="缩小"
                  aria-label="缩小窗口"
                  className="flex h-[32px] w-[32px] items-center justify-center rounded-full text-white/82 transition-colors hover:bg-white/[0.14] hover:text-white active:scale-95"
                >
                  <Minus className="h-[15px] w-[15px]" aria-hidden="true" />
                </button>
              )}
              {onToggleFullscreenWindow && (
                <button
                  type="button"
                  onClick={onToggleFullscreenWindow}
                  title={isFullscreen ? '还原' : '放大'}
                  aria-label={isFullscreen ? '还原窗口' : '放大窗口'}
                  className="flex h-[32px] w-[32px] items-center justify-center rounded-full text-white/82 transition-colors hover:bg-white/[0.14] hover:text-white active:scale-95"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-[14px] w-[14px]" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-[14px] w-[14px]" aria-hidden="true" />
                  )}
                </button>
              )}
              {onCloseWindow && (
                <button
                  type="button"
                  onClick={onCloseWindow}
                  title="关闭"
                  aria-label="关闭窗口"
                  className="flex h-[32px] w-[32px] items-center justify-center rounded-full text-white/82 transition-colors hover:bg-[#E5484D]/85 hover:text-white active:scale-95"
                >
                  <X className="h-[15px] w-[15px]" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Notifications handled by LucianBellMenu (#074) */}

        {/* Account Dropdown (mirrors original pwUserbarDropdown with aurora & 4 stats) */}
        {openMenu === 'user' && (
          <div
            role="menu"
            aria-label="用户账户"
            className="mdn-glass-dropdown mdn-sheet-in mdn-aurora absolute right-0 top-[48px] z-50 w-[290px] overflow-hidden rounded-[22px] p-4"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[16px] font-bold text-white ring-2 ring-white/25"
                style={{ background: profile.avatarColor }}
              >
                {profile.nickname.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-white">{profile.nickname}</p>
                <p className="mt-0.5 truncate text-[12px] text-white/60">
                  <span className="mr-1.5 text-[var(--mdn-gold-light)]">{profile.tier}</span>
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <div className="rounded-[14px] bg-white/[0.08] p-2.5 ring-1 ring-inset ring-white/10">
                <p className="text-[11px] text-white/55">观影时长</p>
                <p className="mdn-tabular mt-0.5 text-[14px] font-semibold text-white">
                  {totalWatchMinutes} 分钟
                </p>
              </div>
              <div className="rounded-[14px] bg-white/[0.08] p-2.5 ring-1 ring-inset ring-white/10">
                <p className="text-[11px] text-white/55">会员到期</p>
                <p className="mdn-tabular mt-0.5 text-[14px] font-semibold text-white">
                  {profile.expireDate}
                </p>
              </div>
              <div className="rounded-[14px] bg-white/[0.08] p-2.5 ring-1 ring-inset ring-white/10">
                <p className="text-[11px] text-white/55">收藏片单</p>
                <p className="mdn-tabular mt-0.5 text-[14px] font-semibold text-white">
                  {favoriteCount} 部
                </p>
              </div>
              <div className="rounded-[14px] bg-white/[0.08] p-2.5 ring-1 ring-inset ring-white/10">
                <p className="text-[11px] text-white/55">已连媒体源</p>
                <p className="mdn-tabular mt-0.5 text-[14px] font-semibold text-white">
                  {sources.length} 个
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenMembership('recharge');
                }}
                className="mdn-dd-item-gold mb-2 flex w-full items-center justify-between rounded-[13px] px-3 py-2.5 text-[13.5px] font-semibold"
              >
                <span className="flex items-center gap-2.5">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                  <span>会员中心</span>
                </span>
                <span className="mdn-dd-sub text-[11px] font-medium">充值 · 兑换</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenProfile();
                }}
                className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[13px] px-3 py-2 text-[13.5px] font-medium"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>个人中心</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenSourceHub();
                }}
                className="mdn-dd-item flex w-full items-center justify-between rounded-[13px] px-3 py-2 text-[13.5px] font-medium"
              >
                <span className="flex items-center gap-2.5">
                  <Server className="h-4 w-4" aria-hidden="true" />
                  <span>媒体源</span>
                </span>
                <span className="mdn-dd-sub mdn-tabular text-[11.5px] text-white/45">
                  {sources.length} 个
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenSettings();
                }}
                className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[13px] px-3 py-2 text-[13.5px] font-medium"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
                <span>系统设置</span>
              </button>

              <div className="my-1.5 border-t border-white/10" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu('none');
                  onOpenAuth('login');
                }}
                className="mdn-dd-item flex w-full items-center gap-2.5 rounded-[13px] px-3 py-2 text-[13.5px] font-medium"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                <span>切换账号</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
