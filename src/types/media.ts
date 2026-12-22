export type MediaKind = 'movie' | 'series' | 'documentary' | 'animation';

export type AppPage = 'home' | 'library' | 'cloud' | 'music';

export type HomeViewMode = 'mine' | 'discover';

export type SortKey = 'rating' | 'year' | 'added' | 'title';

export type PosterOrientation = 'portrait' | 'landscape';

export type ServerProtocol = 'emby' | 'jellyfin' | 'plex' | 'feiniu';

export type CloudProtocol = 'cd2' | 'openlist' | 'webdav' | 'guangya' | 'smb' | 'sftp';

export type SourceProtocol = ServerProtocol | CloudProtocol;

export type SourceCategory = 'server' | 'cloud';

export interface MediaSource {
  id: string;
  name: string;
  protocol: SourceProtocol;
  category: SourceCategory;
  url: string;
  username?: string;
  apiKey?: string;
  status: 'online' | 'syncing' | 'offline';
  itemCount: number;
  lastSync: string;
  latencyMs?: number;
  isDefault?: boolean;
  isDemo?: boolean;
  note?: string;
}

export interface CloudFileNode {
  id: string;
  sourceId: string;
  path: string;
  name: string;
  type: 'folder' | 'video' | 'subtitle' | 'strm';
  size?: string;
  sizeBytes?: number;
  modifiedAt: string;
  resolution?: string;
  codec?: string;
  hdr?: string;
  linkedMediaId?: string;
  children?: CloudFileNode[];
}

export interface FolderFavorite {
  id: string;
  sourceId: string;
  name: string;
  path: string;
}

export interface Episode {
  id: string;
  number: number;
  title: string;
  durationSec: number;
  summary: string;
  airDate?: string;
  watched?: boolean;
}

export interface SubtitleCue {
  startSec: number;
  endSec: number;
  zh: string;
  en: string;
}

export interface SourceVersion {
  id: string;
  sourceId: string;
  serverName: string;
  protocol: SourceProtocol;
  label: string;
  fileSize: string;
  bitrate: string;
  resolution: string;
  hdr: string;
  videoCodec: string;
  videoProfile: string;
  frameRate: string;
  bitDepth: string;
  colorPrimaries: string;
  colorSpace: string;
  audio: string;
  audioFormat: string;
  channels: string;
  container: string;
  subtitles: string;
  available: boolean;
}

export interface MediaItem {
  id: string;
  title: string;
  originalTitle: string;
  kind: MediaKind;
  genre: string;
  year: number;
  addedAt: string;
  durationSec: number;
  rating: number;
  tmdbId: string;
  format: string;
  audio: string;
  director: string;
  cast: string[];
  region: string;
  synopsis: string;
  heroImage?: string;
  posterImage?: string;
  accentGradient: string;
  ambientRgb?: string;
  posterMotif: 'orbital' | 'compass' | 'wave' | 'aperture' | 'prism' | 'monolith';
  featured?: boolean;
  isTop10?: number;
  airDay?: number; // 0 = 周一 ... 6 = 周日
  airTime?: string;
  nextEpisodeLabel?: string;
  collectionIds?: string[];
  sourceIds: string[];
  versions: SourceVersion[];
  episodes?: Episode[];
  subtitles: SubtitleCue[];
  sampleDanmaku: string[];
}

export interface CuratedCollection {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  itemIds: string[];
  accent: string;
  group?: string;
  tint?: string;
}

export interface WatchProgress {
  itemId: string;
  episodeId?: string;
  positionSec: number;
  durationSec: number;
  updatedAt: number;
  completed?: boolean;
  sourceId?: string;
}

export interface TrackingEntry {
  itemId: string;
  currentEpisode: number;
  totalEpisodes: number;
  updatedAt: number;
}

export interface DanmakuEntry {
  id: string;
  text: string;
  lane: number;
  color: string;
  createdAt: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  mediaId?: string;
}

export type MembershipTier = '标准版' | '尊享会员' | '永久 PRO';

export type AuthMode =
  | 'login'
  | 'register'
  | 'forgot'
  | 'changePwd'
  | 'bindEmail'
  | 'devices';

export type MembershipTab = 'recharge' | 'redeem' | 'history';

export type PaymentMethod = 'wechat' | 'alipay';

export interface UserProfile {
  nickname: string;
  email: string;
  tier: MembershipTier;
  expireDate: string;
  avatarColor: string;
  username?: string;
  emailBound?: boolean;
  loggedIn?: boolean;
}

export interface LocalAccount {
  id: string;
  username: string;
  nickname: string;
  email: string;
  emailBound: boolean;
  password: string;
  avatarColor: string;
  tier: MembershipTier;
  expireDate: string;
  lastLoginAt: number;
}

export interface MembershipPlan {
  id: string;
  name: string;
  badge?: string;
  priceYuan: number;
  originalPriceYuan?: number;
  days: number;
  isLifetime?: boolean;
  highlight?: boolean;
  description: string;
  perks: string[];
}

export interface OrderRecord {
  id: string;
  planId: string;
  planName: string;
  amountYuan: number;
  method: PaymentMethod;
  createdAt: number;
  status: 'paid';
  expireAfter: string;
}

export interface RedeemRecord {
  id: string;
  code: string;
  label: string;
  daysAdded: number;
  isLifetime?: boolean;
  redeemedAt: number;
  expireAfter: string;
}

export interface DeviceSession {
  id: string;
  name: string;
  os: string;
  location: string;
  lastActive: string;
  isCurrent?: boolean;
}

export interface AppSettings {
  defaultOrientation: PosterOrientation;
  gridColumnsPortrait: 4 | 5 | 6;
  gridColumnsLandscape: 3 | 4 | 5;
  glassIntensity: 'standard' | 'high' | 'lite';
  ambientBlur: boolean;
  reduceMotion: boolean;
  defaultSpeed: number;
  autoSkipIntro: boolean;
  defaultSubtitle: 'zh' | 'both' | 'en' | 'off';
  hdrPreset: 'standard' | 'hdr-enhance' | 'dovi-fix' | 'anime';
  danmakuDefaultOn: boolean;
  danmakuOpacity: number;
  danmakuFontSize: number;
  danmakuArea: 'top' | 'half' | 'full';
  showServerUrls: boolean;
  minimalPoster: boolean;
}

export interface LyricLine {
  timeSec: number;
  text: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  linkedMediaId: string;
  format: string;
  audioUrl?: string;
  lyrics?: LyricLine[];
  isCustom?: boolean;
}
