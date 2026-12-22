import type {
  DeviceSession,
  LocalAccount,
  MembershipPlan,
  UserProfile,
} from '../types/media';

export const LIFETIME_EXPIRE_DATE = '永久有效';

export const AVATAR_SWATCHES = [
  'linear-gradient(135deg, #D4AF37 0%, #8A6E24 100%)',
  'linear-gradient(135deg, #0A84FF 0%, #5856D6 100%)',
  'linear-gradient(135deg, #30D158 0%, #0E6E4E 100%)',
  'linear-gradient(135deg, #BF5AF2 0%, #5E229E 100%)',
  'linear-gradient(135deg, #FF9F0A 0%, #B84C00 100%)',
];

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'plan-month',
    name: '月卡',
    priceYuan: 18,
    originalPriceYuan: 25,
    days: 30,
    description: '轻量体验 Meridian Pro 全部影音增强特性',
    perks: ['多源聚合无限挂载', '4K 超分与 HDR 增强', '影院声场音效预设'],
  },
  {
    id: 'plan-quarter',
    name: '季卡',
    badge: '省 ¥15',
    priceYuan: 45,
    originalPriceYuan: 60,
    days: 90,
    description: '折合 ¥15 / 月，追剧观影高性价比之选',
    perks: ['含月卡全部权益', '原盘 ISO / BDMV 秒播', '优先体验新播放内核'],
  },
  {
    id: 'plan-year',
    name: '年卡',
    badge: '最受欢迎',
    priceYuan: 128,
    originalPriceYuan: 216,
    days: 365,
    highlight: true,
    description: '折合 ¥10.6 / 月，家庭影音库全年无忧',
    perks: ['含季卡全部权益', '多端设备数量上限提升至 10 台', '独占直通 PCM 无损输出', '智能刮削仲裁增强'],
  },
  {
    id: 'plan-lifetime',
    name: '永久 PRO',
    badge: '买断尊享',
    priceYuan: 298,
    originalPriceYuan: 598,
    days: 0,
    isLifetime: true,
    description: '一次开通终身有效，享受未来全部大版本升级',
    perks: ['全部 PRO 权益永久解锁', '专属暗金会员徽章', '多设备与多网盘无限并发', '全格式解码引擎持续更新'],
  },
];

export interface DemoRedeemDefinition {
  code: string;
  label: string;
  days: number;
  isLifetime?: boolean;
  hint: string;
}

export const DEMO_REDEEM_CODES: DemoRedeemDefinition[] = [
  {
    code: 'MERIDIAN-PRO-30',
    label: '尊享会员 30 天',
    days: 30,
    hint: '延长 30 天',
  },
  {
    code: 'MERIDIAN-YEAR-365',
    label: '尊享会员年卡 365 天',
    days: 365,
    hint: '延长 365 天',
  },
  {
    code: 'MERIDIAN-LIFE-2026',
    label: '永久 PRO 典藏卡',
    days: 0,
    isLifetime: true,
    hint: '永久解锁',
  },
];

export interface ProCompareItem {
  id: string;
  tabLabel: string;
  title: string;
  freeLabel: string;
  freeSummary: string;
  freeMetrics: Array<{ label: string; value: string }>;
  proLabel: string;
  proSummary: string;
  proMetrics: Array<{ label: string; value: string }>;
  accent: string;
}

export const PRO_COMPARE_ITEMS: ProCompareItem[] = [
  {
    id: 'multisource',
    tabLabel: '多源聚合',
    title: '多服务器与云盘统一海报墙',
    freeLabel: '标准版',
    freeSummary: '最多同时激活 2 个媒体源，需手动切换浏览不同库。',
    freeMetrics: [
      { label: '挂载上限', value: '2 个源' },
      { label: '跨库版本合并', value: '基础' },
      { label: '云盘并发', value: '单线程' },
    ],
    proLabel: 'PRO',
    proSummary: 'Emby / Jellyfin / Plex / CD2 / WebDAV 无限挂载，自动去重聚合同片多版本。',
    proMetrics: [
      { label: '挂载上限', value: '无限' },
      { label: '跨库版本合并', value: '智能聚合' },
      { label: '云盘并发', value: '8 路加速' },
    ],
    accent: '#D4AF37',
  },
  {
    id: 'upscale',
    tabLabel: '4K 超分补帧',
    title: '高动态画质增强与帧率平滑',
    freeLabel: '标准版',
    freeSummary: '标准线性缩放与基础色调映射，1080p 源在大屏易出现涂抹感。',
    freeMetrics: [
      { label: '色彩映射', value: 'SDR 标准' },
      { label: '超分锐化', value: '关闭' },
      { label: '动态补帧', value: '原生帧率' },
    ],
    proLabel: 'PRO',
    proSummary: 'HDR10 / 杜比视界自适应映射，边缘重建超分锐化与丝滑运动补偿。',
    proMetrics: [
      { label: '色彩映射', value: 'DV / HDR 增强' },
      { label: '超分锐化', value: '4K 自适应' },
      { label: '动态补帧', value: '60fps 平滑' },
    ],
    accent: '#0A84FF',
  },
  {
    id: 'soundstage',
    tabLabel: '影院声场音效',
    title: '环绕声场调校与对白增强',
    freeLabel: '标准版',
    freeSummary: '双声道立体声直接混合输出，夜间观影爆炸声与人声反差较大。',
    freeMetrics: [
      { label: '空间声场', value: '关闭' },
      { label: '人声增强', value: '基础' },
      { label: '夜间响度', value: '无平衡' },
    ],
    proLabel: 'PRO',
    proSummary: '模拟全景影厅混响与低音下潜，动态压限让深夜对白依旧清晰饱满。',
    proMetrics: [
      { label: '空间声场', value: 'IMAX 剧场' },
      { label: '人声增强', value: '清晰度 +4dB' },
      { label: '夜间响度', value: '智能平衡' },
    ],
    accent: '#BF5AF2',
  },
  {
    id: 'pcm',
    tabLabel: '独占直通 PCM',
    title: '母带级音频直通输出',
    freeLabel: '标准版',
    freeSummary: '经系统混音器重采样至 48kHz，动态细节存在轻度损耗。',
    freeMetrics: [
      { label: '采样率', value: '48kHz 重采样' },
      { label: '输出通路', value: '共享混音' },
      { label: '位深', value: '16-bit' },
    ],
    proLabel: 'PRO',
    proSummary: '绕过系统混音直接输出源码与无损 PCM，保留原声轨每一丝动态层次。',
    proMetrics: [
      { label: '采样率', value: '源码直出 192kHz' },
      { label: '输出通路', value: '独占直通' },
      { label: '位深', value: '24-bit 无损' },
    ],
    accent: '#30D158',
  },
  {
    id: 'iso',
    tabLabel: '原盘 ISO 秒播',
    title: '蓝光原盘目录与高码率缓冲',
    freeLabel: '标准版',
    freeSummary: '高码率原盘拖动进度条需要较长预读，多音轨切换偶有卡顿。',
    freeMetrics: [
      { label: '首帧起播', value: '约 3.2s' },
      { label: '拖动响应', value: '1.5s 缓冲' },
      { label: '原盘字幕', value: '外挂为主' },
    ],
    proLabel: 'PRO',
    proSummary: '智能分片预取配合内存环缓冲，原盘 ISO / BDMV 起播与拖动近乎瞬时。',
    proMetrics: [
      { label: '首帧起播', value: '约 0.4s' },
      { label: '拖动响应', value: '即时响应' },
      { label: '原盘字幕', value: 'PGS / ASS 全兼容' },
    ],
    accent: '#FF9F0A',
  },
  {
    id: 'scrape',
    tabLabel: '智能刮削仲裁',
    title: '元数据匹配与版本校准',
    freeLabel: '标准版',
    freeSummary: '依赖文件名严格匹配，冷门剧集与合集目录易出现识别偏差。',
    freeMetrics: [
      { label: '识别规则', value: '基础正则' },
      { label: 'NFO 编辑器', value: '只读预览' },
      { label: '冲突仲裁', value: '手动重搜' },
    ],
    proLabel: 'PRO',
    proSummary: '多源海报与词条交叉校验，支持一键重匹配 TMDB 与在线编辑 NFO 信息。',
    proMetrics: [
      { label: '识别规则', value: '多因子校验' },
      { label: 'NFO 编辑器', value: '即时读写' },
      { label: '冲突仲裁', value: '自动优选' },
    ],
    accent: '#5AC8FA',
  },
  {
    id: 'engine',
    tabLabel: '自研播放内核',
    title: '硬件解码与高码率稳帧引擎',
    freeLabel: '标准版',
    freeSummary: '默认系统软硬混合解码，4K 60fps 高码率场景功耗偏高。',
    freeMetrics: [
      { label: '解码路径', value: '标准兼容' },
      { label: '缓存上限', value: '128 MB' },
      { label: 'HDR 渲染', value: '基础通道' },
    ],
    proLabel: 'PRO',
    proSummary: '全链路零拷贝硬件渲染管线，兼顾低功耗续航与极致色准输出。',
    proMetrics: [
      { label: '解码路径', value: '全硬解零拷贝' },
      { label: '缓存上限', value: '1024 MB' },
      { label: 'HDR 渲染', value: '10-bit 高精' },
    ],
    accent: '#FFD60A',
  },
];

export const DEFAULT_ACCOUNTS: LocalAccount[] = [
  {
    id: 'acc-meridian-main',
    username: 'meridian_demo',
    nickname: 'Meridian 影迷',
    email: 'cinema@meridian.local',
    emailBound: true,
    password: 'demo',
    avatarColor: AVATAR_SWATCHES[0],
    tier: '尊享会员',
    expireDate: '2027-12-31',
    lastLoginAt: Date.now() - 1000 * 60 * 5,
  },
  {
    id: 'acc-guest-standard',
    username: 'guest_cine',
    nickname: '客厅访客',
    email: 'guest@meridian.local',
    emailBound: false,
    password: 'demo',
    avatarColor: AVATAR_SWATCHES[1],
    tier: '标准版',
    expireDate: '2025-12-31',
    lastLoginAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
  },
];

export const DEFAULT_DEVICES: DeviceSession[] = [
  {
    id: 'dev-current-web',
    name: '当前浏览器 · Meridian Web',
    os: 'Desktop Browser',
    location: '本地会话',
    lastActive: '当前在线',
    isCurrent: true,
  },
  {
    id: 'dev-apple-tv',
    name: '客厅 Apple TV 4K',
    os: 'tvOS 18',
    location: '上海 · 局域网',
    lastActive: '2 小时前',
  },
  {
    id: 'dev-iphone',
    name: 'iPhone 16 Pro',
    os: 'iOS 18',
    location: '上海',
    lastActive: '昨天 22:18',
  },
  {
    id: 'dev-macbook',
    name: 'MacBook Pro 14"',
    os: 'macOS 15',
    location: '杭州',
    lastActive: '3 天前',
  },
];

export const AGREEMENT_SECTIONS = {
  terms: {
    title: '用户服务协议（演示说明）',
    paragraphs: [
      '1. Meridian 为本地优先的沉浸式流媒体播放器界面演示应用。所有账号、验证码、激活码与支付订单均仅保存在您当前浏览器的 localStorage 中，不涉及真实服务器传输或实际资金扣款。',
      '2. 您可以自由使用界面内提供的演示兑换码体验会员权益延长、永久 PRO 解锁、订单记录与会员凭证卡展示等功能。',
      '3. 请勿在本演示环境的密码或表单中输入您在其他真实网站使用的敏感密码或个人信息。',
      '4. 如需清空全部演示数据，可在「个人中心 → 账户与资源」中长按「长按恢复默认数据」。',
    ],
  },
  privacy: {
    title: '隐私政策（本地优先）',
    paragraphs: [
      '1. 数据存储：您的观影进度、收藏片单、媒体源配置、演示账号列表、兑换及订单记录均仅存储在浏览器本地存储中。',
      '2. 无第三方跟踪：本演示应用不会将您的账户表单数据、邮箱或观看记录上传至任何远程服务器或广告平台。',
      '3. 随时可导出或删除：支持在个人中心一键导出 JSON 备份，或随时移除已保存的本地账号与设备记录。',
    ],
  },
} as const;

export function extendExpireDate(
  currentExpire: string,
  daysToAdd: number,
  isLifetime?: boolean
): string {
  if (isLifetime || currentExpire === LIFETIME_EXPIRE_DATE) {
    return LIFETIME_EXPIRE_DATE;
  }
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  let base = now;
  const parsed = Date.parse(currentExpire);
  if (!Number.isNaN(parsed)) {
    const existing = new Date(parsed);
    existing.setHours(0, 0, 0, 0);
    if (existing > now) {
      base = existing;
    }
  }

  const next = new Date(base.getTime());
  next.setDate(next.getDate() + daysToAdd);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, '0');
  const d = String(next.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function profileFromAccount(account: LocalAccount): UserProfile {
  return {
    nickname: account.nickname,
    username: account.username,
    email: account.email,
    emailBound: account.emailBound,
    tier: account.tier,
    expireDate: account.expireDate,
    avatarColor: account.avatarColor,
    loggedIn: true,
  };
}

export function formatShortDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${mo}-${day} ${h}:${mi}`;
}
