import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { FEATURED_ITEMS, MEDIA_CATALOG, MUSIC_TRACKS } from './data/catalog';
import {
  INITIAL_FOLDER_FAVORITES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SOURCES,
} from './data/sources';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_DEVICES,
  DEMO_REDEEM_CODES,
  LIFETIME_EXPIRE_DATE,
  extendExpireDate,
  profileFromAccount,
} from './data/membership';
import type {
  AppPage,
  AppSettings,
  AuthMode,
  CuratedCollection,
  DeviceSession,
  FolderFavorite,
  HomeViewMode,
  LocalAccount,
  MediaItem,
  MediaSource,
  MembershipPlan,
  MembershipTab,
  MusicTrack,
  NotificationItem,
  OrderRecord,
  PaymentMethod,
  RedeemRecord,
  SourceProtocol,
  TrackingEntry,
  UserProfile,
  WatchProgress,
} from './types/media';
import { AuthModal } from './components/AuthModal';
import { CloudBrowserPage } from './components/CloudBrowserPage';
import { CollectionModal } from './components/CollectionModal';
import { DetailModal } from './components/DetailModal';
import { HomePage } from './components/HomePage';
import { LibraryPage } from './components/LibraryPage';
import { MembershipModal } from './components/MembershipModal';
import { MiniPlayerIsland } from './components/MiniPlayerIsland';
import { MusicPage } from './components/MusicPage';
import { ProfileModal } from './components/ProfileModal';
import { SearchOverlay } from './components/SearchOverlay';
import { SettingsModal } from './components/SettingsModal';
import { SourceHubModal } from './components/SourceHubModal';
import { TheaterPlayer } from './components/TheaterPlayer';
import { TopBar } from './components/TopBar';
import { TrackingModal } from './components/TrackingModal';
import {
  LucianToastStack,
  type LucianToastHandle,
  type LucianToastKind,
} from './components/lucian/LucianToastStack';

const STORAGE_KEYS = {
  favorites: 'meridian:v2:favorites',
  watched: 'meridian:v2:watched',
  progress: 'meridian:v2:progress',
  tracking: 'meridian:v2:tracking',
  sources: 'meridian:v2:sources',
  folderFavs: 'meridian:v2:folderFavs',
  settings: 'meridian:v2:settings',
  profile: 'meridian:v2:profile',
  accounts: 'meridian:v2:accounts',
  orders: 'meridian:v2:orders',
  redeems: 'meridian:v2:redeems',
  devices: 'meridian:v2:devices',
  trialClaimed: 'meridian:v2:trialClaimed',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  defaultOrientation: 'portrait',
  gridColumnsPortrait: 5,
  gridColumnsLandscape: 3,
  glassIntensity: 'standard',
  ambientBlur: true,
  reduceMotion: false,
  defaultSpeed: 1,
  autoSkipIntro: true,
  defaultSubtitle: 'both',
  hdrPreset: 'standard',
  danmakuDefaultOn: true,
  danmakuOpacity: 0.88,
  danmakuFontSize: 17,
  danmakuArea: 'half',
  showServerUrls: false,
  minimalPoster: false,
};

const DEFAULT_PROFILE: UserProfile = {
  nickname: 'Meridian 影迷',
  username: 'meridian_demo',
  email: 'cinema@meridian.local',
  emailBound: true,
  loggedIn: true,
  tier: '尊享会员',
  expireDate: '2027-12-31',
  avatarColor: 'linear-gradient(135deg, #D4AF37 0%, #8A6E24 100%)',
};

function createSeedProgress(): Record<string, WatchProgress> {
  const now = Date.now();
  return {
    'orbital-horizon': {
      itemId: 'orbital-horizon',
      positionSec: Math.round(8880 * 0.38),
      durationSec: 8880,
      updatedAt: now - 120_000,
      sourceId: 'srv-emby-main',
    },
    'rain-after-dusk': {
      itemId: 'rain-after-dusk',
      episodeId: 'rain-e2',
      positionSec: Math.round(3060 * 0.54),
      durationSec: 3060,
      updatedAt: now - 360_000,
      sourceId: 'cld-cd2',
    },
  };
}

function createSeedTracking(): Record<string, TrackingEntry> {
  const now = Date.now();
  return {
    'rain-after-dusk': { itemId: 'rain-after-dusk', currentEpisode: 2, totalEpisodes: 4, updatedAt: now },
    'amber-meridian': { itemId: 'amber-meridian', currentEpisode: 1, totalEpisodes: 3, updatedAt: now },
    'northern-signal': { itemId: 'northern-signal', currentEpisode: 1, totalEpisodes: 2, updatedAt: now },
  };
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface PlayingSession {
  item: MediaItem;
  episodeId?: string;
  selectedVersionId?: string;
  streamUrl?: string;
  initialPositionSec: number;
}

const MOBILE_PAGES: Array<{ id: AppPage; label: string }> = [
  { id: 'home', label: '首页' },
  { id: 'library', label: '放映厅' },
  { id: 'cloud', label: '云盘' },
  { id: 'music', label: '音乐' },
];

export const App: React.FC = () => {
  const [activePage, setActivePage] = useState<AppPage>('home');
  const [homeViewMode, setHomeViewMode] = useState<HomeViewMode>('mine');
  const [heroIndex, setHeroIndex] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  const [sources, setSources] = useState<MediaSource[]>(() => {
    const LEGACY_NAMES: Record<string, string> = {
      '主家庭影院 Emby': 'Emby',
      '家庭影院': 'Emby',
      '开源库 Jellyfin': 'Jellyfin',
      '开源影库': 'Jellyfin',
      '异地 Plex 节点': 'Plex',
      '异地节点': 'Plex',
      'CloudDrive2 聚合盘': 'CloudDrive2',
      '聚合云盘': 'CloudDrive2',
      'OpenList 影库目录': 'OpenList',
      '网盘目录': 'OpenList',
      '私人 WebDAV': 'WebDAV',
      '私人存储': 'WebDAV',
    };
    const loaded = loadJSON(STORAGE_KEYS.sources, INITIAL_SOURCES);
    return loaded.map((s) =>
      LEGACY_NAMES[s.name] ? { ...s, name: LEGACY_NAMES[s.name] } : s
    );
  });
  const [activeSourceId, setActiveSourceId] = useState<string>(
    () => INITIAL_SOURCES[0]?.id ?? ''
  );
  const [folderFavorites, setFolderFavorites] = useState<FolderFavorite[]>(() =>
    loadJSON(STORAGE_KEYS.folderFavs, INITIAL_FOLDER_FAVORITES)
  );

  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJSON(STORAGE_KEYS.favorites, ['orbital-horizon', 'deep-current'])
  );
  const [watched, setWatched] = useState<string[]>(() =>
    loadJSON(STORAGE_KEYS.watched, ['desert-monolith'])
  );
  const [progressMap, setProgressMap] = useState<Record<string, WatchProgress>>(() =>
    loadJSON(STORAGE_KEYS.progress, createSeedProgress())
  );
  const [trackingMap, setTrackingMap] = useState<Record<string, TrackingEntry>>(() =>
    loadJSON(STORAGE_KEYS.tracking, createSeedTracking())
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJSON(STORAGE_KEYS.settings, {}),
  }));
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadJSON(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [accounts, setAccounts] = useState<LocalAccount[]>(() =>
    loadJSON(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS)
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadJSON(STORAGE_KEYS.orders, [])
  );
  const [redeemRecords, setRedeemRecords] = useState<RedeemRecord[]>(() =>
    loadJSON(STORAGE_KEYS.redeems, [])
  );
  const [devices, setDevices] = useState<DeviceSession[]>(() =>
    loadJSON(STORAGE_KEYS.devices, DEFAULT_DEVICES)
  );
  const [trialClaimed, setTrialClaimed] = useState<boolean>(() =>
    loadJSON(STORAGE_KEYS.trialClaimed, false)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [orientation, setOrientation] = useState(settings.defaultOrientation);
  const [portraitCols, setPortraitCols] = useState<4 | 5 | 6>(settings.gridColumnsPortrait);
  const [landscapeCols, setLandscapeCols] = useState<3 | 4 | 5>(settings.gridColumnsLandscape);

  // Overlays & Modals
  const [inspectedItem, setInspectedItem] = useState<MediaItem | null>(null);
  const [activeCollection, setActiveCollection] = useState<CuratedCollection | null>(null);
  const [playingSession, setPlayingSession] = useState<PlayingSession | null>(null);
  const [miniSession, setMiniSession] = useState<{
    item: MediaItem;
    episodeId?: string;
    selectedVersionId?: string;
    streamUrl?: string;
    isPlaying: boolean;
  } | null>(null);
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>(MUSIC_TRACKS);
  const [musicTrackIndex, setMusicTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicPos, setMusicPos] = useState(42);
  const [musicMiniVisible, setMusicMiniVisible] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioUrlsRef = useRef<Map<string, string>>(new Map());

  const [searchOpen, setSearchOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'appearance' | 'playback' | 'danmaku' | 'hotkeys'>('appearance');
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalState, setAuthModalState] = useState<{ open: boolean; mode: AuthMode }>({
    open: false,
    mode: 'login',
  });
  const [membershipModalState, setMembershipModalState] = useState<{
    open: boolean;
    tab: MembershipTab;
  }>({ open: false, tab: 'recharge' });
  const [sourceHubState, setSourceHubState] = useState<{ open: boolean; protocol?: SourceProtocol }>({
    open: false,
  });
  const [windowState, setWindowState] = useState<'normal' | 'minimized' | 'closed'>('normal');
  const [isAppFullscreen, setIsAppFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsAppFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toastStackRef = useRef<LucianToastHandle>(null);

  const notify = useCallback((message: string, kind?: LucianToastKind) => {
    const inferredKind: LucianToastKind =
      kind ??
      (/失败|错误|无效|无法/.test(message)
        ? 'err'
        : /已加入|已收藏|已标记|已导出|已保存|已更新|已添加|已刷新|已完成|已恢复/.test(message)
          ? 'ok'
          : 'info');
    toastStackRef.current?.push({
      kind: inferredKind,
      title: message,
      subtitle: 'Meridian · 刚刚',
    });
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites)); } catch { /* ignore */ }
  }, [favorites]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.watched, JSON.stringify(watched)); } catch { /* ignore */ }
  }, [watched]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progressMap)); } catch { /* ignore */ }
  }, [progressMap]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.tracking, JSON.stringify(trackingMap)); } catch { /* ignore */ }
  }, [trackingMap]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(sources)); } catch { /* ignore */ }
  }, [sources]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.folderFavs, JSON.stringify(folderFavorites)); } catch { /* ignore */ }
  }, [folderFavorites]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings)); } catch { /* ignore */ }
  }, [settings]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile)); } catch { /* ignore */ }
  }, [profile]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts)); } catch { /* ignore */ }
  }, [accounts]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)); } catch { /* ignore */ }
  }, [orders]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.redeems, JSON.stringify(redeemRecords)); } catch { /* ignore */ }
  }, [redeemRecords]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(devices)); } catch { /* ignore */ }
  }, [devices]);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEYS.trialClaimed, JSON.stringify(trialClaimed)); } catch { /* ignore */ }
  }, [trialClaimed]);

  // Apply appearance attributes to <html>
  useEffect(() => {
    document.documentElement.dataset.glass = settings.glassIntensity;
    document.documentElement.dataset.motion = settings.reduceMotion ? 'reduced' : 'full';
  }, [settings.glassIntensity, settings.reduceMotion]);

  // Sync scroll state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global Cmd+K / Ctrl+K and ? shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !playingSession) {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === '?' && !playingSession) {
        e.preventDefault();
        setSettingsInitialTab('hotkeys');
        setSettingsOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playingSession]);

  // Cleanup any imported local audio blob URLs on unmount
  useEffect(() => {
    const urls = audioUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Global OST music playback (real <audio> when audioUrl is present, simulated timer for demo tracks)
  const currentMusicTrack = musicTracks[musicTrackIndex] ?? musicTracks[0];

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !currentMusicTrack?.audioUrl) return;
    if (musicPlaying) {
      el.play().catch(() => {
        setMusicPlaying(false);
      });
    } else {
      el.pause();
    }
  }, [currentMusicTrack?.audioUrl, currentMusicTrack?.id, musicPlaying]);

  useEffect(() => {
    if (!musicPlaying || !currentMusicTrack || currentMusicTrack.audioUrl) return;
    const timer = window.setInterval(() => {
      setMusicPos((prev) => {
        if (prev + 1 >= currentMusicTrack.durationSec) {
          setMusicTrackIndex((i) => (i + 1) % musicTracks.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [musicPlaying, currentMusicTrack, musicTracks.length]);

  const handleMusicSeek = useCallback(
    (sec: number) => {
      setMusicPos(sec);
      if (audioRef.current && currentMusicTrack?.audioUrl) {
        audioRef.current.currentTime = sec;
      }
    },
    [currentMusicTrack?.audioUrl]
  );

  const handleImportLocalAudio = useCallback(
    (file: File) => {
      const objectUrl = URL.createObjectURL(file);
      const id = `local-trk-${Date.now()}`;
      audioUrlsRef.current.set(id, objectUrl);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      const ext = file.name.split('.').pop()?.toUpperCase() || 'AUDIO';
      const newTrack: MusicTrack = {
        id,
        title: cleanName,
        artist: '本地音频文件',
        album: '本地导入',
        durationSec: 180,
        linkedMediaId: '',
        format: ext,
        audioUrl: objectUrl,
        isCustom: true,
      };
      setMusicTracks((prev) => {
        const next = [newTrack, ...prev];
        return next;
      });
      setMusicTrackIndex(0);
      setMusicPos(0);
      setMusicPlaying(true);
      setMusicMiniVisible(true);
      notify(`已导入并开始播放「${cleanName}」`, 'ok');
    },
    [notify]
  );

  const handleAddAudioUrl = useCallback(
    (url: string, title?: string) => {
      const id = `url-trk-${Date.now()}`;
      const newTrack: MusicTrack = {
        id,
        title: title || url.split('/').pop()?.split('?')[0] || '在线音频流',
        artist: '直链音频',
        album: '在线流媒体',
        durationSec: 180,
        linkedMediaId: '',
        format: 'STREAM',
        audioUrl: url,
        isCustom: true,
      };
      setMusicTracks((prev) => [newTrack, ...prev]);
      setMusicTrackIndex(0);
      setMusicPos(0);
      setMusicPlaying(true);
      setMusicMiniVisible(true);
      notify(`已添加直链音频「${newTrack.title}」`, 'ok');
    },
    [notify]
  );

  const handleRemoveTrack = useCallback(
    (trackId: string) => {
      const blobUrl = audioUrlsRef.current.get(trackId);
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
        audioUrlsRef.current.delete(trackId);
      }
      setMusicTracks((prev) => {
        const idx = prev.findIndex((t) => t.id === trackId);
        const next = prev.filter((t) => t.id !== trackId);
        if (idx === musicTrackIndex) {
          setMusicPlaying(false);
          setMusicPos(0);
          setMusicTrackIndex(0);
        } else if (idx >= 0 && idx < musicTrackIndex) {
          setMusicTrackIndex((i) => Math.max(0, i - 1));
        }
        return next;
      });
      notify('已移除该导入曲目');
    },
    [musicTrackIndex, notify]
  );

  // Live progress ticking for minimized video Dynamic Island
  useEffect(() => {
    if (!miniSession || !miniSession.isPlaying || playingSession) return;
    const timer = window.setInterval(() => {
      setProgressMap((prev) => {
        const cur = prev[miniSession.item.id];
        const dur = cur?.durationSec ?? miniSession.item.durationSec;
        const nextPos = Math.min(dur, (cur?.positionSec ?? 0) + 1);
        return {
          ...prev,
          [miniSession.item.id]: {
            itemId: miniSession.item.id,
            episodeId: miniSession.episodeId ?? cur?.episodeId,
            positionSec: nextPos,
            durationSec: dur,
            updatedAt: Date.now(),
            completed: dur > 0 && nextPos / dur >= 0.96,
            sourceId: cur?.sourceId,
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [miniSession, playingSession]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const watchedSet = useMemo(() => new Set(watched), [watched]);

  const totalWatchMinutes = useMemo(() => {
    const sec = Object.values(progressMap).reduce((sum, p) => sum + p.positionSec, 0);
    return Math.max(0, Math.round(sec / 60)) + watched.length * 95;
  }, [progressMap, watched.length]);

  const handleSelectPage = useCallback((page: AppPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleFavorite = useCallback(
    (itemId: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(itemId);
        const item = MEDIA_CATALOG.find((m) => m.id === itemId);
        notify(exists ? `已取消收藏《${item?.title ?? ''}》` : `已加入收藏《${item?.title ?? ''}》`);
        return exists ? prev.filter((id) => id !== itemId) : [itemId, ...prev];
      });
    },
    [notify]
  );

  const toggleWatched = useCallback(
    (itemId: string) => {
      setWatched((prev) => {
        const exists = prev.includes(itemId);
        const item = MEDIA_CATALOG.find((m) => m.id === itemId);
        notify(exists ? `已取消已看标记《${item?.title ?? ''}》` : `已标记《${item?.title ?? ''}》为已看`);
        return exists ? prev.filter((id) => id !== itemId) : [itemId, ...prev];
      });
    },
    [notify]
  );

  const saveProgress = useCallback((progress: WatchProgress) => {
    setProgressMap((prev) => ({
      ...prev,
      [progress.itemId]: progress,
    }));
    if (progress.completed) {
      setWatched((prev) => (prev.includes(progress.itemId) ? prev : [progress.itemId, ...prev]));
    }
  }, []);

  const handlePlay = useCallback(
    (item: MediaItem, episodeId?: string, versionId?: string, streamUrl?: string) => {
      const existing = progressMap[item.id];
      const targetEpisodeId = episodeId ?? existing?.episodeId ?? item.episodes?.[0]?.id;
      const shouldResume =
        !streamUrl && existing && (!targetEpisodeId || existing.episodeId === targetEpisodeId);
      const initialPositionSec = shouldResume && !existing.completed ? existing.positionSec : 0;

      setInspectedItem(null);
      setMiniSession(null);
      setMusicPlaying(false);
      setPlayingSession({
        item,
        episodeId: targetEpisodeId,
        selectedVersionId: versionId ?? item.versions[0]?.id,
        streamUrl,
        initialPositionSec,
      });
    },
    [progressMap]
  );

  const handleClosePlayer = useCallback(
    (latest: WatchProgress) => {
      saveProgress(latest);
      setPlayingSession(null);
    },
    [saveProgress]
  );

  const handleMinimizePlayer = useCallback(
    (latest: WatchProgress) => {
      saveProgress(latest);
      const current = playingSession;
      setPlayingSession(null);
      if (current) {
        setMiniSession({
          item: current.item,
          episodeId: latest.episodeId,
          selectedVersionId: current.selectedVersionId,
          streamUrl: current.streamUrl,
          isPlaying: true,
        });
        notify('已收起至底部灵动岛迷你播放器');
      }
    },
    [notify, playingSession, saveProgress]
  );

  const handleUpdateTracking = useCallback(
    (itemId: string, currentEpisode: number, totalEpisodes: number) => {
      setTrackingMap((prev) => ({
        ...prev,
        [itemId]: { itemId, currentEpisode, totalEpisodes, updatedAt: Date.now() },
      }));
    },
    []
  );

  const handleEpisodeComplete = useCallback(
    (itemId: string, epNumber: number, totalEps: number) => {
      setTrackingMap((prev) => {
        const existing = prev[itemId];
        if (existing && existing.currentEpisode >= epNumber) return prev;
        return {
          ...prev,
          [itemId]: {
            itemId,
            currentEpisode: Math.min(totalEps, epNumber),
            totalEpisodes: totalEps,
            updatedAt: Date.now(),
          },
        };
      });
      notify(`已自动推进追剧进度至第 ${epNumber} 集`);
    },
    [notify]
  );

  const handleSaveSource = useCallback((source: MediaSource) => {
    setSources((prev) => {
      const exists = prev.some((s) => s.id === source.id);
      return exists ? prev.map((s) => (s.id === source.id ? source : s)) : [source, ...prev];
    });
    setActiveSourceId(source.id);
  }, []);

  const handleDeleteSource = useCallback((sourceId: string) => {
    setSources((prev) => prev.filter((s) => s.id !== sourceId));
  }, []);

  const handleToggleFolderFavorite = useCallback(
    (fav: Omit<FolderFavorite, 'id'>) => {
      setFolderFavorites((prev) => {
        const hit = prev.find((f) => f.sourceId === fav.sourceId && f.path === fav.path);
        if (hit) {
          notify(`已取消收藏目录「${fav.name}」`);
          return prev.filter((f) => f.id !== hit.id);
        }
        notify(`已收藏目录「${fav.name}」`);
        return [{ ...fav, id: `fav-${Date.now()}` }, ...prev];
      });
    },
    [notify]
  );

  const handleExportBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      settings,
      sources,
      favorites,
      watched,
      trackingMap,
      progressMap,
      accounts,
      orders,
      redeemRecords,
      devices,
      trialClaimed,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('已导出备份 meridian-backup.json', 'ok');
  }, [
    accounts,
    devices,
    favorites,
    notify,
    orders,
    profile,
    progressMap,
    redeemRecords,
    settings,
    sources,
    trackingMap,
    trialClaimed,
    watched,
  ]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        if (text.length > 2 * 1024 * 1024) {
          notify('备份文件过大，无法导入', 'err');
          return;
        }
        const parsed = JSON.parse(text) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          notify('备份文件格式无效', 'err');
          return;
        }
        if (Array.isArray(parsed.favorites)) {
          setFavorites(parsed.favorites.filter((x): x is string => typeof x === 'string'));
        }
        if (Array.isArray(parsed.watched)) {
          setWatched(parsed.watched.filter((x): x is string => typeof x === 'string'));
        }
        if (Array.isArray(parsed.sources)) {
          const validSources = parsed.sources.filter(
            (s): s is MediaSource =>
              Boolean(s) && typeof s === 'object' && typeof (s as MediaSource).id === 'string'
          );
          if (validSources.length > 0) setSources(validSources);
        }
        if (parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)) {
          setSettings((prev) => ({
            ...prev,
            ...(parsed.settings as Partial<AppSettings>),
          }));
        }
        if (parsed.profile && typeof parsed.profile === 'object' && !Array.isArray(parsed.profile)) {
          setProfile((prev) => ({
            ...prev,
            ...(parsed.profile as Partial<UserProfile>),
          }));
        }
        if (parsed.progressMap && typeof parsed.progressMap === 'object' && !Array.isArray(parsed.progressMap)) {
          setProgressMap(parsed.progressMap as Record<string, WatchProgress>);
        }
        if (parsed.trackingMap && typeof parsed.trackingMap === 'object' && !Array.isArray(parsed.trackingMap)) {
          setTrackingMap(parsed.trackingMap as Record<string, TrackingEntry>);
        }
        if (Array.isArray(parsed.accounts)) {
          setAccounts(parsed.accounts as LocalAccount[]);
        }
        if (Array.isArray(parsed.orders)) {
          setOrders(parsed.orders as OrderRecord[]);
        }
        if (Array.isArray(parsed.redeemRecords)) {
          setRedeemRecords(parsed.redeemRecords as RedeemRecord[]);
        }
        if (Array.isArray(parsed.devices)) {
          setDevices(parsed.devices as DeviceSession[]);
        }
        if (typeof parsed.trialClaimed === 'boolean') {
          setTrialClaimed(parsed.trialClaimed);
        }
        notify('已成功从 JSON 备份恢复配置与记录', 'ok');
      } catch {
        notify('导入失败：无法解析 JSON 备份文件', 'err');
      }
    },
    [notify]
  );

  const syncProfileAndAccount = useCallback((nextProfile: UserProfile) => {
    setProfile(nextProfile);
    if (!nextProfile.username) return;
    setAccounts((prev) =>
      prev.map((a) =>
        a.username === nextProfile.username
          ? {
              ...a,
              nickname: nextProfile.nickname,
              email: nextProfile.email,
              emailBound: nextProfile.emailBound ?? a.emailBound,
              tier: nextProfile.tier,
              expireDate: nextProfile.expireDate,
              avatarColor: nextProfile.avatarColor,
            }
          : a
      )
    );
  }, []);

  const handleLogin = useCallback(
    (account: LocalAccount) => {
      const updated = { ...account, lastLoginAt: Date.now() };
      setAccounts((prev) => prev.map((a) => (a.id === account.id ? updated : a)));
      setProfile(profileFromAccount(updated));
      notify(`已登录并切换至「${account.nickname}」`, 'ok');
    },
    [notify]
  );

  const handleRegister = useCallback(
    (payload: {
      username: string;
      nickname: string;
      email: string;
      password: string;
      avatarColor: string;
    }) => {
      const exists = accounts.some(
        (a) =>
          a.username.toLowerCase() === payload.username.toLowerCase() ||
          a.email.toLowerCase() === payload.email.toLowerCase()
      );
      if (exists) {
        return { ok: false, error: '该用户名或邮箱已被本地注册，请直接登录' };
      }
      const newAcc: LocalAccount = {
        id: `acc-${Date.now()}`,
        username: payload.username,
        nickname: payload.nickname,
        email: payload.email,
        emailBound: true,
        password: payload.password,
        avatarColor: payload.avatarColor,
        tier: '标准版',
        expireDate: '未开通',
        lastLoginAt: Date.now(),
      };
      setAccounts((prev) => [newAcc, ...prev]);
      setProfile(profileFromAccount(newAcc));
      notify(`已创建并登录新账号「${newAcc.nickname}」`, 'ok');
      return { ok: true };
    },
    [accounts, notify]
  );

  const handleResetPassword = useCallback(
    (email: string, newPassword: string) => {
      const hit = accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
      if (!hit) return { ok: false, error: '未找到绑定该邮箱的本地账号' };
      setAccounts((prev) =>
        prev.map((a) => (a.id === hit.id ? { ...a, password: newPassword } : a))
      );
      notify(`已重置账号「${hit.nickname}」的演示密码`, 'ok');
      return { ok: true };
    },
    [accounts, notify]
  );

  const handleChangePassword = useCallback(
    (oldPassword: string, newPassword: string) => {
      const hit = accounts.find((a) => a.username === profile.username) ?? accounts[0];
      if (!hit) return { ok: false, error: '当前无有效登录账号' };
      if (hit.password && hit.password !== oldPassword) {
        return { ok: false, error: '当前密码不正确（默认演示密码为 demo）' };
      }
      setAccounts((prev) =>
        prev.map((a) => (a.id === hit.id ? { ...a, password: newPassword } : a))
      );
      notify('已更新当前账号的本地演示密码', 'ok');
      return { ok: true };
    },
    [accounts, notify, profile.username]
  );

  const handleBindEmail = useCallback(
    (email: string) => {
      syncProfileAndAccount({ ...profile, email, emailBound: true });
      notify(`已绑定邮箱 ${email}`, 'ok');
    },
    [notify, profile, syncProfileAndAccount]
  );

  const handleRemoveAccount = useCallback(
    (accountId: string) => {
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
      notify('已从快捷切换列表中移除该本地账号');
    },
    [notify]
  );

  const handleRemoveDevice = useCallback(
    (deviceId: string) => {
      setDevices((prev) => prev.filter((d) => d.id !== deviceId));
      notify('已将该设备安全下线', 'ok');
    },
    [notify]
  );

  const handleLogout = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      nickname: '访客模式',
      tier: '标准版',
      expireDate: '未开通',
      loggedIn: false,
    }));
    notify('已退出当前账号并切换至访客态');
  }, [notify]);

  const handleCompleteOrder = useCallback(
    (plan: MembershipPlan, method: PaymentMethod): OrderRecord => {
      const nextExpire = extendExpireDate(profile.expireDate, plan.days, plan.isLifetime);
      const nextTier: UserProfile['tier'] =
        plan.isLifetime || profile.tier === '永久 PRO' ? '永久 PRO' : '尊享会员';
      const order: OrderRecord = {
        id: `MDN${String(Date.now()).slice(-8)}`,
        planId: plan.id,
        planName: plan.name,
        amountYuan: plan.priceYuan,
        method,
        createdAt: Date.now(),
        status: 'paid',
        expireAfter: nextExpire,
      };
      setOrders((prev) => [order, ...prev]);
      syncProfileAndAccount({ ...profile, tier: nextTier, expireDate: nextExpire });
      notify(`已开通 ${plan.name}，有效期至 ${nextExpire}`, 'ok');
      return order;
    },
    [notify, profile, syncProfileAndAccount]
  );

  const handleRedeemCode = useCallback(
    (rawCode: string): { ok: boolean; error?: string; record?: RedeemRecord } => {
      const normalized = rawCode.trim().toUpperCase();
      const def = DEMO_REDEEM_CODES.find((c) => c.code.toUpperCase() === normalized);
      if (!def) {
        return {
          ok: false,
          error: '未识别的激活码，请使用页面提供的演示兑换码',
        };
      }
      const alreadyUsed = redeemRecords.some((r) => r.code.toUpperCase() === normalized);
      if (alreadyUsed) {
        return { ok: false, error: '该演示激活码已被兑换过，请尝试其他兑换码' };
      }
      const nextExpire = extendExpireDate(profile.expireDate, def.days, def.isLifetime);
      const nextTier: UserProfile['tier'] =
        def.isLifetime || profile.expireDate === LIFETIME_EXPIRE_DATE
          ? '永久 PRO'
          : '尊享会员';
      const record: RedeemRecord = {
        id: `RDM-${Date.now()}`,
        code: def.code,
        label: def.label,
        daysAdded: def.days,
        isLifetime: def.isLifetime,
        redeemedAt: Date.now(),
        expireAfter: nextExpire,
      };
      setRedeemRecords((prev) => [record, ...prev]);
      syncProfileAndAccount({ ...profile, tier: nextTier, expireDate: nextExpire });
      notify(`兑换成功：${def.label}，有效期至 ${nextExpire}`, 'ok');
      return { ok: true, record };
    },
    [notify, profile, redeemRecords, syncProfileAndAccount]
  );

  const handleClaimTrial = useCallback(() => {
    if (trialClaimed) return;
    const nextExpire = extendExpireDate(profile.expireDate, 7, false);
    const nextTier: UserProfile['tier'] =
      profile.tier === '永久 PRO' ? '永久 PRO' : '尊享会员';
    const record: RedeemRecord = {
      id: `TRIAL-${Date.now()}`,
      code: 'TRIAL-7DAYS',
      label: '新用户 7 天 PRO 体验卡',
      daysAdded: 7,
      redeemedAt: Date.now(),
      expireAfter: nextExpire,
    };
    setTrialClaimed(true);
    setRedeemRecords((prev) => [record, ...prev]);
    syncProfileAndAccount({ ...profile, tier: nextTier, expireDate: nextExpire });
    notify(`已领取 7 天体验卡，有效期至 ${nextExpire}`, 'ok');
  }, [notify, profile, syncProfileAndAccount, trialClaimed]);

  const handleResetAll = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try { window.localStorage.removeItem(k); } catch { /* ignore */ }
    });
    setSources(INITIAL_SOURCES);
    setActiveSourceId(INITIAL_SOURCES[0]?.id ?? '');
    setFolderFavorites(INITIAL_FOLDER_FAVORITES);
    setFavorites(['orbital-horizon', 'deep-current']);
    setWatched(['desert-monolith']);
    setProgressMap(createSeedProgress());
    setTrackingMap(createSeedTracking());
    setSettings(DEFAULT_SETTINGS);
    setProfile(DEFAULT_PROFILE);
    setAccounts(DEFAULT_ACCOUNTS);
    setOrders([]);
    setRedeemRecords([]);
    setDevices(DEFAULT_DEVICES);
    setTrialClaimed(false);
    notify('已恢复默认演示数据');
  }, [notify]);

  const cycleCols = () => {
    if (orientation === 'portrait') {
      const next: 4 | 5 | 6 = portraitCols === 4 ? 5 : portraitCols === 5 ? 6 : 4;
      setPortraitCols(next);
      setSettings((s) => ({ ...s, gridColumnsPortrait: next }));
    } else {
      const next: 3 | 4 | 5 = landscapeCols === 3 ? 4 : landscapeCols === 4 ? 5 : 3;
      setLandscapeCols(next);
      setSettings((s) => ({ ...s, gridColumnsLandscape: next }));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--mdn-bg-base)] text-[var(--mdn-text)]">
      <TopBar
        activePage={activePage}
        onSelectPage={handleSelectPage}
        homeViewMode={homeViewMode}
        onChangeHomeView={setHomeViewMode}
        sources={sources}
        activeSourceId={activeSourceId}
        onSelectSource={setActiveSourceId}
        showServerUrls={settings.showServerUrls}
        onToggleShowUrls={() =>
          setSettings((s) => ({ ...s, showServerUrls: !s.showServerUrls }))
        }
        onOpenSourceHub={(protocol) => setSourceHubState({ open: true, protocol })}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenTracking={() => setTrackingOpen(true)}
        trackingCount={Object.keys(trackingMap).length}
        notifications={notifications}
        onMarkRead={(id) =>
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
        }
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onOpenNotificationMedia={(mediaId) => {
          const hit = MEDIA_CATALOG.find((m) => m.id === mediaId);
          if (hit) setInspectedItem(hit);
        }}
        onOpenSettings={() => {
          setSettingsInitialTab('appearance');
          setSettingsOpen(true);
        }}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAuth={(mode) => setAuthModalState({ open: true, mode })}
        onOpenMembership={(tab) => setMembershipModalState({ open: true, tab })}
        profile={profile}
        totalWatchMinutes={totalWatchMinutes}
        favoriteCount={favorites.length}
        scrolled={scrolled}
        isFullscreen={isAppFullscreen}
        onMinimizeWindow={() => {
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => undefined);
          }
          setWindowState('minimized');
        }}
        onToggleFullscreenWindow={async () => {
          try {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
              await document.documentElement.requestFullscreen();
            } else if (document.fullscreenElement && document.exitFullscreen) {
              await document.exitFullscreen();
            }
          } catch {
            notify('当前预览环境不支持全屏切换');
          }
        }}
        onCloseWindow={() => {
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => undefined);
          }
          setMusicPlaying(false);
          setMiniSession((prev) => (prev ? { ...prev, isPlaying: false } : null));
          setWindowState('closed');
        }}
      />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            items={MEDIA_CATALOG}
            featuredItems={FEATURED_ITEMS}
            heroIndex={heroIndex}
            onSelectHeroIndex={setHeroIndex}
            homeViewMode={homeViewMode}
            onChangeHomeView={setHomeViewMode}
            sources={sources}
            activeSourceId={activeSourceId}
            progressMap={progressMap}
            trackingMap={trackingMap}
            favorites={favoriteSet}
            watched={watchedSet}
            orientation={orientation}
            onChangeOrientation={(o) => {
              setOrientation(o);
              setSettings((s) => ({ ...s, defaultOrientation: o }));
            }}
            portraitCols={portraitCols}
            landscapeCols={landscapeCols}
            minimalPoster={settings.minimalPoster}
            onCycleCols={cycleCols}
            onPlay={handlePlay}
            onInspect={setInspectedItem}
            onToggleFavorite={toggleFavorite}
            onOpenTracking={() => setTrackingOpen(true)}
            onSelectCollection={setActiveCollection}
            onNotify={notify}
          />
        )}

        {activePage === 'library' && (
          <LibraryPage
            items={MEDIA_CATALOG}
            sources={sources}
            activeSourceId={activeSourceId}
            progressMap={progressMap}
            favorites={favoriteSet}
            watched={watchedSet}
            orientation={orientation}
            onChangeOrientation={(o) => {
              setOrientation(o);
              setSettings((s) => ({ ...s, defaultOrientation: o }));
            }}
            portraitCols={portraitCols}
            landscapeCols={landscapeCols}
            minimalPoster={settings.minimalPoster}
            onCycleCols={cycleCols}
            onPlay={handlePlay}
            onInspect={setInspectedItem}
            onToggleFavorite={toggleFavorite}
            onSelectCollection={setActiveCollection}
          />
        )}

        {activePage === 'cloud' && (
          <CloudBrowserPage
            sources={sources}
            activeSourceId={activeSourceId}
            onSelectSource={setActiveSourceId}
            folderFavorites={folderFavorites}
            onToggleFolderFavorite={handleToggleFolderFavorite}
            onRemoveFolderFavorite={(id) =>
              setFolderFavorites((prev) => prev.filter((f) => f.id !== id))
            }
            catalog={MEDIA_CATALOG}
            onInspectMedia={setInspectedItem}
            onPlayMedia={(item, streamUrl) => handlePlay(item, undefined, undefined, streamUrl)}
            onOpenSourceHub={(protocol) => setSourceHubState({ open: true, protocol })}
            onNotify={notify}
          />
        )}

        {activePage === 'music' && (
          <MusicPage
            tracks={musicTracks}
            catalog={MEDIA_CATALOG}
            trackIndex={musicTrackIndex}
            playing={musicPlaying}
            positionSec={musicPos}
            onSelectTrack={(idx) => {
              setMusicTrackIndex(idx);
              setMusicPos(0);
              setMusicPlaying(true);
              setMusicMiniVisible(true);
            }}
            onTogglePlay={() => {
              setMusicPlaying((p) => {
                const next = !p;
                if (next) setMusicMiniVisible(true);
                return next;
              });
            }}
            onSeek={handleMusicSeek}
            onPrev={() => {
              setMusicTrackIndex((i) => (i - 1 + musicTracks.length) % musicTracks.length);
              setMusicPos(0);
            }}
            onNext={() => {
              setMusicTrackIndex((i) => (i + 1) % musicTracks.length);
              setMusicPos(0);
            }}
            onInspectMedia={setInspectedItem}
            onImportLocalAudio={handleImportLocalAudio}
            onAddAudioUrl={handleAddAudioUrl}
            onRemoveTrack={handleRemoveTrack}
            onNotify={notify}
          />
        )}
      </main>

      {/* Hidden global audio element for imported local / direct URL tracks */}
      {currentMusicTrack?.audioUrl && (
        <audio
          ref={audioRef}
          src={currentMusicTrack.audioUrl}
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setMusicTracks((prev) =>
                prev.map((t) =>
                  t.id === currentMusicTrack.id ? { ...t, durationSec: Math.round(dur) } : t
                )
              );
            }
          }}
          onTimeUpdate={(e) => {
            setMusicPos(e.currentTarget.currentTime);
          }}
          onEnded={() => {
            setMusicTrackIndex((i) => (i + 1) % musicTracks.length);
            setMusicPos(0);
          }}
          onError={() => {
            setMusicPlaying(false);
            notify('无法解码该音频源，请更换文件或有效直链', 'err');
          }}
        />
      )}

      {/* Mobile Bottom Navigation Bar (only below lg) */}
      <nav
        aria-label="移动端主导航"
        className="mdn-glass fixed inset-x-4 bottom-4 z-[80] flex items-center justify-around rounded-full p-1 lg:hidden"
      >
        {MOBILE_PAGES.map((p) => {
          const active = activePage === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPage(p.id)}
              className={`min-h-[38px] flex-1 rounded-full text-[13px] font-medium transition-colors ${
                active ? 'bg-white/95 text-[#111]' : 'text-white/75'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </nav>

      {/* Quiet minimal footer */}
      <footer className="border-t border-white/[0.06] px-5 pb-24 pt-8 sm:px-8 lg:pb-10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 text-[12.5px] text-white/40 sm:flex-row sm:items-center">
          <span className="font-[var(--mdn-font-display)] font-semibold text-white/70">
            Meridian · 沉浸流媒体播放器
          </span>
          <span>
            支持 Emby / Jellyfin / Plex / CloudDrive2 / OpenList / WebDAV · 所有配置与进度本地保存
          </span>
        </div>
      </footer>

      {/* Mini Dynamic Island Player (Video or Global OST Music) */}
      {miniSession && !playingSession ? (
        <MiniPlayerIsland
          mode="video"
          item={miniSession.item}
          progress={progressMap[miniSession.item.id]}
          isPlaying={miniSession.isPlaying}
          onTogglePlay={() =>
            setMiniSession((prev) => (prev ? { ...prev, isPlaying: !prev.isPlaying } : null))
          }
          onExpand={() =>
            handlePlay(
              miniSession.item,
              miniSession.episodeId,
              miniSession.selectedVersionId,
              miniSession.streamUrl
            )
          }
          onDismiss={() => setMiniSession(null)}
        />
      ) : (
        musicMiniVisible &&
        currentMusicTrack &&
        activePage !== 'music' &&
        !playingSession && (
          <MiniPlayerIsland
            mode="music"
            track={currentMusicTrack}
            linkedMedia={MEDIA_CATALOG.find((m) => m.id === currentMusicTrack.linkedMediaId)}
            positionSec={musicPos}
            isPlaying={musicPlaying}
            onTogglePlay={() => setMusicPlaying((p) => !p)}
            onExpand={() => handleSelectPage('music')}
            onDismiss={() => {
              setMusicPlaying(false);
              setMusicMiniVisible(false);
            }}
            onNext={() => {
              setMusicTrackIndex((i) => (i + 1) % musicTracks.length);
              setMusicPos(0);
            }}
          />
        )
      )}

      {/* Search Overlay */}
      {searchOpen && (
        <SearchOverlay
          items={MEDIA_CATALOG}
          onClose={() => setSearchOpen(false)}
          onInspect={setInspectedItem}
          onPlay={(item) => handlePlay(item)}
        />
      )}

      {/* Collection Modal */}
      {activeCollection && (
        <CollectionModal
          collection={activeCollection}
          items={MEDIA_CATALOG}
          progressMap={progressMap}
          favorites={favoriteSet}
          watched={watchedSet}
          onClose={() => setActiveCollection(null)}
          onInspect={setInspectedItem}
          onPlay={(item) => handlePlay(item)}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {/* Detail Overlay */}
      {inspectedItem && (
        <DetailModal
          item={inspectedItem}
          catalog={MEDIA_CATALOG}
          ambientBlur={settings.ambientBlur}
          progress={progressMap[inspectedItem.id]}
          tracking={trackingMap[inspectedItem.id]}
          isFavorite={favoriteSet.has(inspectedItem.id)}
          isWatched={watchedSet.has(inspectedItem.id)}
          onClose={() => setInspectedItem(null)}
          onPlay={(item, epId, versionId) => handlePlay(item, epId, versionId)}
          onSelectRelated={setInspectedItem}
          onToggleFavorite={toggleFavorite}
          onToggleWatched={toggleWatched}
          onUpdateTracking={handleUpdateTracking}
          onNotify={notify}
        />
      )}

      {/* Tracking Calendar Modal */}
      {trackingOpen && (
        <TrackingModal
          items={MEDIA_CATALOG}
          trackingMap={trackingMap}
          onClose={() => setTrackingOpen(false)}
          onInspect={setInspectedItem}
          onPlay={handlePlay}
          onUpdateTracking={handleUpdateTracking}
        />
      )}

      {/* Source / Server / Cloud Hub Modal */}
      {sourceHubState.open && (
        <SourceHubModal
          sources={sources}
          initialProtocol={sourceHubState.protocol}
          onClose={() => setSourceHubState({ open: false })}
          onSaveSource={handleSaveSource}
          onDeleteSource={handleDeleteSource}
          onNotify={notify}
        />
      )}

      {/* Personal Center Modal */}
      {profileOpen && (
        <ProfileModal
          profile={profile}
          onUpdateProfile={syncProfileAndAccount}
          sources={sources}
          catalog={MEDIA_CATALOG}
          favorites={favoriteSet}
          watched={watchedSet}
          progressMap={progressMap}
          trackingCount={Object.keys(trackingMap).length}
          totalWatchMinutes={totalWatchMinutes}
          onClose={() => setProfileOpen(false)}
          onOpenSourceHub={() => setSourceHubState({ open: true })}
          onOpenAuth={(mode) => setAuthModalState({ open: true, mode })}
          onOpenMembership={(tab) => setMembershipModalState({ open: true, tab })}
          onInspect={setInspectedItem}
          onPlay={(item) => handlePlay(item)}
          onClearHistory={() => {
            setProgressMap({});
            notify('已清空观看记录');
          }}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onResetAll={handleResetAll}
        />
      )}

      {/* Auth & Account Security Modal */}
      {authModalState.open && (
        <AuthModal
          initialMode={authModalState.mode}
          profile={profile}
          accounts={accounts}
          devices={devices}
          onClose={() => setAuthModalState((prev) => ({ ...prev, open: false }))}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onResetPassword={handleResetPassword}
          onChangePassword={handleChangePassword}
          onBindEmail={handleBindEmail}
          onRemoveAccount={handleRemoveAccount}
          onRemoveDevice={handleRemoveDevice}
          onLogout={handleLogout}
          onNotify={notify}
        />
      )}

      {/* Membership Recharge & Redeem Center Modal */}
      {membershipModalState.open && (
        <MembershipModal
          initialTab={membershipModalState.tab}
          profile={profile}
          orders={orders}
          redeemRecords={redeemRecords}
          trialClaimed={trialClaimed}
          onClose={() => setMembershipModalState((prev) => ({ ...prev, open: false }))}
          onCompleteOrder={handleCompleteOrder}
          onRedeemCode={handleRedeemCode}
          onClaimTrial={handleClaimTrial}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          initialTab={settingsInitialTab}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Fullscreen Theater Player */}
      {playingSession && (
        <TheaterPlayer
          item={playingSession.item}
          settings={settings}
          initialEpisodeId={playingSession.episodeId}
          initialPositionSec={playingSession.initialPositionSec}
          selectedVersionId={playingSession.selectedVersionId}
          initialStreamUrl={playingSession.streamUrl}
          onClose={handleClosePlayer}
          onMinimize={handleMinimizePlayer}
          onSaveProgress={saveProgress}
          onEpisodeComplete={handleEpisodeComplete}
          onNotify={notify}
        />
      )}

      {/* Lucian #070 Stacking Toast Notifications */}
      <LucianToastStack ref={toastStackRef} />

      {/* App-level Minimized Dock */}
      {windowState === 'minimized' && (
        <div className="mdn-fade-in fixed inset-0 z-[200] flex items-end justify-center bg-black/72 pb-8 backdrop-blur-2xl">
          <div className="flex items-center gap-3 rounded-full border border-white/[0.12] bg-[#141417]/92 py-2 pl-4 pr-2 shadow-[0_24px_64px_rgba(0,0,0,0.72)]">
            <span className="h-2 w-2 rounded-full bg-white/75" aria-hidden="true" />
            <span className="text-[13.5px] font-medium tracking-wide text-white/90">
              Meridian · 沉浸影像馆
            </span>
            <button
              type="button"
              onClick={() => setWindowState('normal')}
              className="ml-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-[#111] transition-transform hover:scale-[1.02]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>还原窗口</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMusicPlaying(false);
                setMiniSession((prev) => (prev ? { ...prev, isPlaying: false } : null));
                setWindowState('closed');
              }}
              aria-label="关闭窗口"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-[#E5484D]/85 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* App-level Closed Standby Overlay */}
      {windowState === 'closed' && (
        <div className="mdn-fade-in fixed inset-0 z-[210] flex flex-col items-center justify-center bg-[#09090b] px-6 text-center">
          <p className="font-[var(--mdn-font-display)] text-[22px] font-semibold tracking-tight text-white">
            Meridian
          </p>
          <p className="mt-2 text-[13px] text-white/48">窗口已关闭，观影进度与配置已自动保存</p>
          <button
            type="button"
            onClick={() => setWindowState('normal')}
            className="mt-6 h-10 rounded-full bg-white px-6 text-[13.5px] font-semibold text-[#111] transition-transform hover:scale-[1.02]"
          >
            重新打开
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
