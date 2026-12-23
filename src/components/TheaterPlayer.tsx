import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  FastForward,
  FileVideo,
  Link2,
  ListVideo,
  Maximize2,
  MessageSquareText,
  Minimize2,
  Minus,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Send,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Subtitles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppSettings, DanmakuEntry, MediaItem, SubtitleCue, WatchProgress } from '../types/media';
import { formatTimecode, progressPercent } from '../utils/format';
import { parseSubtitleFile } from '../utils/subtitleParser';
import { ArtworkFrame } from './ArtworkFrame';

type SubtitleMode = 'zh' | 'both' | 'en' | 'off';
type PlayerPanel = 'none' | 'url' | 'speed' | 'subtitle' | 'settings' | 'episodes' | 'danmaku';
type AspectMode = 'contain' | 'cover' | '16/9' | '21/9';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const SUB_MODES: SubtitleMode[] = ['zh', 'both', 'en', 'off'];
const SUB_MODE_LABEL: Record<SubtitleMode, string> = {
  zh: '中文',
  both: '双语',
  en: 'English',
  off: '关闭',
};

const DANMAKU_LANE_SETS: Record<AppSettings['danmakuArea'], number[]> = {
  top: [12, 20, 28],
  half: [14, 23, 32, 41, 50],
  full: [12, 22, 34, 46, 58, 70, 80],
};

const HDR_PRESETS: AppSettings['hdrPreset'][] = ['standard', 'hdr-enhance', 'dovi-fix', 'anime'];
const HDR_PRESET_LABEL: Record<AppSettings['hdrPreset'], string> = {
  standard: '标准',
  'hdr-enhance': 'HDR增强',
  'dovi-fix': '杜比修复',
  anime: '动漫锐化',
};

const ASPECT_MODES: AspectMode[] = ['contain', 'cover', '16/9', '21/9'];
const ASPECT_LABEL: Record<AspectMode, string> = {
  contain: '适应',
  cover: '填充',
  '16/9': '16:9',
  '21/9': '21:9',
};

const PLAYER_PREFS_KEY = 'meridian:v2:playerPrefs';
interface ItemPlayerPrefs {
  speed?: number;
  subtitleMode?: SubtitleMode;
  subOffsetSec?: number;
  aspectMode?: AspectMode;
}

function readItemPrefs(itemId: string): ItemPlayerPrefs {
  try {
    const raw = window.localStorage.getItem(PLAYER_PREFS_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as Record<string, ItemPlayerPrefs>;
    return all[itemId] ?? {};
  } catch {
    return {};
  }
}

function writeItemPrefs(itemId: string, prefs: ItemPlayerPrefs): void {
  try {
    const raw = window.localStorage.getItem(PLAYER_PREFS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, ItemPlayerPrefs>) : {};
    all[itemId] = prefs;
    window.localStorage.setItem(PLAYER_PREFS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

interface TheaterPlayerProps {
  item: MediaItem;
  settings: AppSettings;
  initialEpisodeId?: string;
  initialPositionSec?: number;
  selectedVersionId?: string;
  initialStreamUrl?: string;
  onClose: (latestProgress: WatchProgress) => void;
  onMinimize: (latestProgress: WatchProgress) => void;
  onSaveProgress: (progress: WatchProgress) => void;
  onEpisodeComplete?: (itemId: string, epNumber: number, totalEps: number) => void;
  onNotify?: (message: string) => void;
}

const POPOVER_BASE =
  'mdn-sheet-in rounded-[16px] border border-white/[0.1] bg-[#141417]/94 shadow-[0_20px_54px_rgba(0,0,0,0.68)] backdrop-blur-2xl';

const ICON_BTN =
  'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/82 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent';

export const TheaterPlayer: React.FC<TheaterPlayerProps> = ({
  item,
  settings,
  initialEpisodeId,
  initialPositionSec = 0,
  selectedVersionId,
  initialStreamUrl,
  onClose,
  onMinimize,
  onSaveProgress,
  onEpisodeComplete,
  onNotify,
}) => {
  const episodes = item.episodes ?? [];
  const initialEpIdx = initialEpisodeId
    ? Math.max(0, episodes.findIndex((e) => e.id === initialEpisodeId))
    : 0;

  const [episodeIndex, setEpisodeIndex] = useState(initialEpIdx);
  const currentEpisode = episodes[episodeIndex];
  const activeVersion =
    item.versions.find((v) => v.id === selectedVersionId) ?? item.versions[0];

  const [streamUrl, setStreamUrl] = useState<string | null>(initialStreamUrl ?? null);
  const [streamLabel, setStreamLabel] = useState<string | null>(
    initialStreamUrl ? '直连流' : null
  );
  const [streamError, setStreamError] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [urlDraft, setUrlDraft] = useState(initialStreamUrl ?? '');

  const [customCues, setCustomCues] = useState<SubtitleCue[] | null>(null);
  const [customSubLabel, setCustomSubLabel] = useState<string | null>(null);

  const baseDurationSec = currentEpisode?.durationSec ?? item.durationSec;
  const durationSec =
    streamUrl && videoDuration && videoDuration > 0 ? videoDuration : baseDurationSec;

  const [positionSec, setPositionSec] = useState(() =>
    Math.min(Math.max(0, initialPositionSec), Math.max(0, baseDurationSec - 1))
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const initialPrefs = useMemo(() => readItemPrefs(item.id), [item.id]);
  const [speed, setSpeed] = useState<number>(initialPrefs.speed ?? settings.defaultSpeed);
  const [volume, setVolume] = useState<number>(0.82);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>(
    initialPrefs.subtitleMode ?? settings.defaultSubtitle
  );
  const [subOffsetSec, setSubOffsetSec] = useState<number>(initialPrefs.subOffsetSec ?? 0);
  const [aspectMode, setAspectMode] = useState<AspectMode>(initialPrefs.aspectMode ?? 'contain');
  const [abLoop, setAbLoop] = useState<{ a: number | null; b: number | null }>({
    a: null,
    b: null,
  });
  const [hdrPreset, setHdrPreset] = useState<AppSettings['hdrPreset']>(settings.hdrPreset);
  const [danmakuEnabled, setDanmakuEnabled] = useState(settings.danmakuDefaultOn);
  const [danmakuInput, setDanmakuInput] = useState('');
  const [danmakuColor, setDanmakuColor] = useState<'#FFFFFF' | '#F1D78A'>('#FFFFFF');
  const [danmakuItems, setDanmakuItems] = useState<DanmakuEntry[]>([]);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [activePanel, setActivePanel] = useState<PlayerPanel>('none');
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);
  const [hoverTime, setHoverTime] = useState<{ pct: number; sec: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const completedEpRef = useRef<Set<string>>(new Set());
  const danmakuTimersRef = useRef<number[]>([]);
  const posRef = useRef(positionSec);
  const epRef = useRef(currentEpisode?.id);
  const durRef = useRef(durationSec);
  const hideTimerRef = useRef<number | null>(null);
  const sampleIdxRef = useRef(0);
  const laneIdxRef = useRef(0);
  const dragCounterRef = useRef(0);
  const activePanelRef = useRef<PlayerPanel>('none');

  posRef.current = positionSec;
  epRef.current = currentEpisode?.id;
  durRef.current = durationSec;
  activePanelRef.current = activePanel;

  const togglePanel = useCallback((panel: PlayerPanel) => {
    setActivePanel((prev) => (prev === panel ? 'none' : panel));
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
  }, []);

  // Persist per-item playback preferences
  useEffect(() => {
    writeItemPrefs(item.id, { speed, subtitleMode, subOffsetSec, aspectMode });
  }, [aspectMode, item.id, speed, subOffsetSec, subtitleMode]);

  const danmakuLanes = DANMAKU_LANE_SETS[settings.danmakuArea] ?? DANMAKU_LANE_SETS.half;

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeObjectUrl();
      danmakuTimersRef.current.forEach((id) => window.clearTimeout(id));
      danmakuTimersRef.current = [];
    };
  }, [revokeObjectUrl]);

  const buildProgress = useCallback(
    (pos = posRef.current): WatchProgress => ({
      itemId: item.id,
      episodeId: epRef.current,
      positionSec: Math.min(pos, durRef.current),
      durationSec: durRef.current,
      updatedAt: Date.now(),
      completed: durRef.current > 0 && pos / durRef.current >= 0.96,
      sourceId: activeVersion?.sourceId,
    }),
    [activeVersion?.sourceId, item.id]
  );

  // Fire episode completion callback once per episode
  useEffect(() => {
    if (!currentEpisode || durationSec <= 0) return;
    const key = `${item.id}:${currentEpisode.id}`;
    if (positionSec / durationSec >= 0.96 && !completedEpRef.current.has(key)) {
      completedEpRef.current.add(key);
      onEpisodeComplete?.(item.id, currentEpisode.number, episodes.length);
    }
  }, [currentEpisode, durationSec, episodes.length, item.id, onEpisodeComplete, positionSec]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Sync HTML5 video element properties
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !streamUrl) return;
    el.playbackRate = speed;
  }, [speed, streamUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !streamUrl) return;
    el.volume = volume;
    el.muted = muted;
  }, [volume, muted, streamUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !streamUrl) return;
    if (isPlaying) {
      el.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      el.pause();
    }
  }, [isPlaying, streamUrl]);

  // Simulated clock only when no real streamUrl is active
  useEffect(() => {
    if (streamUrl || !isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.25, (now - lastTime) / 1000);
      lastTime = now;
      setPositionSec((prev) => {
        const next = prev + dt * speed;
        if (abLoop.a !== null && abLoop.b !== null && abLoop.b > abLoop.a && next >= abLoop.b) {
          return abLoop.a;
        }
        if (next >= durRef.current) {
          setIsPlaying(false);
          if (episodes.length > 1 && episodeIndex < episodes.length - 1) {
            setNextCountdown(8);
          }
          return durRef.current;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [abLoop.a, abLoop.b, episodeIndex, episodes.length, isPlaying, speed, streamUrl]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      onSaveProgress(buildProgress());
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPlaying, buildProgress, onSaveProgress]);

  const pushDanmaku = useCallback(
    (text: string, color = '#FFFFFF') => {
      const lane = laneIdxRef.current % danmakuLanes.length;
      laneIdxRef.current += 1;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setDanmakuItems((prev) => [
        ...prev.slice(-14),
        { id, text, lane, color, createdAt: Date.now() },
      ]);
      const timerId = window.setTimeout(() => {
        setDanmakuItems((prev) => prev.filter((d) => d.id !== id));
        danmakuTimersRef.current = danmakuTimersRef.current.filter((t) => t !== timerId);
      }, 10800);
      danmakuTimersRef.current.push(timerId);
    },
    [danmakuLanes.length]
  );

  useEffect(() => {
    if (!danmakuEnabled || !isPlaying || item.sampleDanmaku.length === 0) return;
    const first = window.setTimeout(() => {
      const line = item.sampleDanmaku[sampleIdxRef.current % item.sampleDanmaku.length];
      sampleIdxRef.current += 1;
      if (line) pushDanmaku(line);
    }, 900);

    const interval = window.setInterval(() => {
      const line = item.sampleDanmaku[sampleIdxRef.current % item.sampleDanmaku.length];
      sampleIdxRef.current += 1;
      if (line) pushDanmaku(line);
    }, 3600);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [danmakuEnabled, isPlaying, item.sampleDanmaku, pushDanmaku]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (isPlaying && activePanelRef.current === 'none') {
      hideTimerRef.current = window.setTimeout(() => {
        if (activePanelRef.current === 'none') {
          setControlsVisible(false);
        }
      }, 3400);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying || activePanel !== 'none') {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    } else {
      revealControls();
    }
  }, [activePanel, isPlaying, revealControls]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  }, []);

  const handleClose = useCallback(() => {
    const latest = buildProgress();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => undefined);
    }
    onClose(latest);
  }, [buildProgress, onClose]);

  const handleMinimize = useCallback(() => {
    const latest = buildProgress();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => undefined);
    }
    onMinimize(latest);
  }, [buildProgress, onMinimize]);

  const seekTo = useCallback(
    (targetSec: number) => {
      const clamped = Math.min(durRef.current, Math.max(0, targetSec));
      if (videoRef.current && streamUrl) {
        videoRef.current.currentTime = clamped;
      }
      setPositionSec(clamped);
      setNextCountdown(null);
      onSaveProgress(buildProgress(clamped));
      revealControls();
    },
    [buildProgress, onSaveProgress, revealControls, streamUrl]
  );

  const seekBy = useCallback(
    (delta: number) => {
      seekTo(posRef.current + delta);
    },
    [seekTo]
  );

  const handleSwitchEpisode = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= episodes.length) return;
      onSaveProgress(buildProgress());
      setEpisodeIndex(nextIdx);
      setPositionSec(0);
      setNextCountdown(null);
      setIsPlaying(true);
      setActivePanel('none');
      if (videoRef.current && streamUrl) {
        videoRef.current.currentTime = 0;
      }
      revealControls();
    },
    [episodes.length, buildProgress, onSaveProgress, revealControls, streamUrl]
  );

  // Auto-next countdown ticker
  useEffect(() => {
    if (nextCountdown === null) return;
    if (nextCountdown <= 0) {
      setNextCountdown(null);
      if (episodeIndex < episodes.length - 1) {
        handleSwitchEpisode(episodeIndex + 1);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setNextCountdown((prev) => (prev === null ? null : prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [episodeIndex, episodes.length, handleSwitchEpisode, nextCountdown]);

  const loadLocalVideo = useCallback(
    (file: File) => {
      revokeObjectUrl();
      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      setStreamUrl(url);
      setStreamLabel(file.name);
      setStreamError(null);
      setVideoDuration(null);
      setPositionSec(0);
      setNextCountdown(null);
      setIsPlaying(true);
      onNotify?.(`已挂载本地视频：${file.name}`);
    },
    [onNotify, revokeObjectUrl]
  );

  const loadDirectUrl = useCallback(
    (raw: string) => {
      const cleaned = raw.trim();
      if (!cleaned) return;
      revokeObjectUrl();
      setStreamUrl(cleaned);
      setStreamLabel('直连视频流');
      setStreamError(null);
      setVideoDuration(null);
      setPositionSec(0);
      setNextCountdown(null);
      setIsPlaying(true);
      setActivePanel('none');
      onNotify?.('已加载直连视频流');
    },
    [onNotify, revokeObjectUrl]
  );

  const clearStream = useCallback(() => {
    revokeObjectUrl();
    setStreamUrl(null);
    setStreamLabel(null);
    setStreamError(null);
    setVideoDuration(null);
    onNotify?.('已切回剧场演示画面');
  }, [onNotify, revokeObjectUrl]);

  const loadSubtitleFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = parseSubtitleFile(text);
        if (parsed.length === 0) {
          onNotify?.('未解析到有效字幕条目，请检查 .srt / .vtt 格式');
          return;
        }
        setCustomCues(parsed);
        setCustomSubLabel(file.name);
        if (subtitleMode === 'off') setSubtitleMode('zh');
        onNotify?.(`已挂载外挂字幕：${file.name}（${parsed.length} 条）`);
      } catch {
        onNotify?.('字幕文件读取失败');
      }
    },
    [onNotify, subtitleMode]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.srt') || lower.endsWith('.vtt')) {
        void loadSubtitleFile(file);
      } else if (file.type.startsWith('video/') || /\.(mp4|webm|mkv|mov|m4v|ogg)$/i.test(lower)) {
        loadLocalVideo(file);
      } else {
        onNotify?.('请拖入视频文件或 .srt / .vtt 字幕文件');
      }
    },
    [loadLocalVideo, loadSubtitleFile, onNotify]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        if (e.key === 'Escape') (target as HTMLElement).blur();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => {
          const next = !prev;
          if (!next) onSaveProgress(buildProgress());
          return next;
        });
        revealControls();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekBy(10);
      } else if (e.code === 'KeyM') {
        setMuted((prev) => !prev);
      } else if (e.code === 'KeyF') {
        toggleFullscreen();
      } else if (e.code === 'KeyI') {
        setShowStats((s) => !s);
      } else if (e.key === 'Escape') {
        if (activePanelRef.current !== 'none') {
          setActivePanel('none');
        } else if (nextCountdown !== null) {
          setNextCountdown(null);
        } else {
          handleClose();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    buildProgress,
    handleClose,
    nextCountdown,
    onSaveProgress,
    revealControls,
    seekBy,
    toggleFullscreen,
  ]);

  const activeCue = useMemo(() => {
    if (subtitleMode === 'off') return null;
    const effectivePos = positionSec - subOffsetSec;
    if (customCues && customCues.length > 0) {
      return customCues.find((c) => effectivePos >= c.startSec && effectivePos < c.endSec) ?? null;
    }
    if (item.subtitles.length === 0) return null;
    const cycle = Math.max(...item.subtitles.map((c) => c.endSec), 1);
    const t = ((effectivePos % cycle) + cycle) % cycle;
    return item.subtitles.find((c) => t >= c.startSec && t < c.endSec) ?? item.subtitles[0];
  }, [customCues, item.subtitles, positionSec, subOffsetSec, subtitleMode]);

  const handleSendDanmaku = (e: React.FormEvent) => {
    e.preventDefault();
    const text = danmakuInput.trim();
    if (!text) return;
    if (!danmakuEnabled) setDanmakuEnabled(true);
    pushDanmaku(text, danmakuColor);
    setDanmakuInput('');
    onNotify?.('弹幕已发送');
  };

  const handleAbLoopCycle = () => {
    if (abLoop.a === null) {
      setAbLoop({ a: positionSec, b: null });
      onNotify?.(`已设 A 点：${formatTimecode(positionSec)}`);
    } else if (abLoop.b === null) {
      if (positionSec <= abLoop.a + 1) {
        onNotify?.('B 点需晚于 A 点至少 1 秒');
      } else {
        setAbLoop({ a: abLoop.a, b: positionSec });
        onNotify?.(`A-B 循环：${formatTimecode(abLoop.a)} – ${formatTimecode(positionSec)}`);
      }
    } else {
      setAbLoop({ a: null, b: null });
      onNotify?.('已取消 A-B 循环');
    }
  };

  const handleScrubMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrubRef.current;
    if (!el || durationSec <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHoverTime({ pct: ratio * 100, sec: ratio * durationSec });
  };

  const pct = progressPercent(positionSec, durationSec);
  const abStartPct = abLoop.a !== null && durationSec > 0 ? progressPercent(abLoop.a, durationSec) : null;
  const abEndPct = abLoop.b !== null && durationSec > 0 ? progressPercent(abLoop.b, durationSec) : null;
  const volumePct = muted ? 0 : Math.round(volume * 100);
  const filterClass =
    hdrPreset === 'hdr-enhance'
      ? 'mdn-filter-hdr-enhance'
      : hdrPreset === 'dovi-fix'
        ? 'mdn-filter-dovi-fix'
        : hdrPreset === 'anime'
          ? 'mdn-filter-anime'
          : '';

  const showSkipIntro = settings.autoSkipIntro && episodes.length > 0 && positionSec < 95;
  const showSkipOutro =
    settings.autoSkipIntro &&
    episodes.length > 1 &&
    durationSec - positionSec < 120 &&
    episodeIndex < episodes.length - 1 &&
    nextCountdown === null;

  const nextEpisode = episodeIndex < episodes.length - 1 ? episodes[episodeIndex + 1] : null;
  const hasAdvancedActive =
    aspectMode !== 'contain' || hdrPreset !== 'standard' || abLoop.a !== null;
  const hasSubActive = Boolean(customSubLabel) || subOffsetSec !== 0;

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label={`正在播放 ${item.title}`}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      onDragEnter={(e) => {
        e.preventDefault();
        dragCounterRef.current += 1;
        setIsDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        e.preventDefault();
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
        if (dragCounterRef.current === 0) setIsDragging(false);
      }}
      onDrop={handleDrop}
      className={`mdn-fade-in fixed inset-0 z-[var(--mdn-z-player)] flex flex-col justify-between overflow-hidden bg-black text-white select-none ${
        controlsVisible ? '' : 'cursor-none'
      }`}
    >
      {/* Hidden file pickers */}
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*,.mkv,.mp4,.webm,.mov,.m4v"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadLocalVideo(file);
          e.target.value = '';
        }}
      />
      <input
        ref={subInputRef}
        type="file"
        accept=".srt,.vtt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void loadSubtitleFile(file);
          e.target.value = '';
        }}
      />

      {/* Video / Stage Background */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden bg-black ${filterClass}`}
      >
        {streamUrl && !streamError ? (
          <video
            ref={videoRef}
            src={streamUrl}
            playsInline
            autoPlay
            className={`bg-black transition-all duration-300 ${
              aspectMode === 'cover'
                ? 'h-full w-full object-cover'
                : aspectMode === '16/9'
                  ? 'aspect-video w-full max-h-full object-cover'
                  : aspectMode === '21/9'
                    ? 'aspect-[21/9] w-full max-h-full object-cover'
                    : 'h-full w-full object-contain'
            }`}
            onLoadedMetadata={(e) => {
              const vid = e.currentTarget;
              if (Number.isFinite(vid.duration) && vid.duration > 0) {
                setVideoDuration(vid.duration);
              }
              vid.volume = volume;
              vid.muted = muted;
              vid.playbackRate = speed;
              if (
                initialPositionSec > 0 &&
                initialPositionSec < vid.duration - 2 &&
                !objectUrlRef.current
              ) {
                vid.currentTime = initialPositionSec;
              }
            }}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              if (abLoop.a !== null && abLoop.b !== null && abLoop.b > abLoop.a && t >= abLoop.b) {
                e.currentTarget.currentTime = abLoop.a;
                setPositionSec(abLoop.a);
                return;
              }
              setPositionSec(t);
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              if (currentEpisode) {
                onEpisodeComplete?.(item.id, currentEpisode.number, episodes.length);
              }
              if (episodes.length > 1 && episodeIndex < episodes.length - 1) {
                setNextCountdown(8);
              }
            }}
            onError={() => {
              setStreamError('浏览器无法直接解码该视频流格式，已保留演示舞台');
              onNotify?.('该视频流无法在浏览器中直接解码，可尝试 MP4/WebM 文件或直链');
            }}
          />
        ) : (
          <div
            className={`h-full w-full transition-opacity duration-500 ${
              isPlaying ? 'opacity-95' : 'opacity-65'
            }`}
          >
            <ArtworkFrame
              item={item}
              variant="landscape"
              className="h-full w-full"
              animateKenBurns={isPlaying}
              priority
            />
          </div>
        )}
        {!streamUrl && (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.45) 78%, rgba(0,0,0,0.82) 100%)',
            }}
          />
        )}
      </div>

      {/* Drag & drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md">
          <div className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-white/45 bg-black/50 px-10 py-8 text-center">
            <Upload className="h-9 w-9 text-white/85" />
            <p className="text-[17px] font-semibold text-white">松开以挂载视频或字幕</p>
            <p className="text-[12.5px] text-white/55">支持 MP4 / WebM / MOV 与 .SRT / .VTT</p>
          </div>
        </div>
      )}

      {/* Danmaku overlay stream */}
      {danmakuEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
          style={{ opacity: settings.danmakuOpacity }}
        >
          {danmakuItems.map((entry) => (
            <span
              key={entry.id}
              className="mdn-danmaku-item absolute left-full whitespace-nowrap font-medium tracking-wide"
              style={{
                top: `${danmakuLanes[entry.lane] ?? 20}%`,
                color: entry.color,
                fontSize: `${settings.danmakuFontSize}px`,
                textShadow: '0 2px 6px rgba(0,0,0,0.82), 0 0 2px rgba(0,0,0,0.9)',
                animation: 'mdn-danmaku-glide 10.5s linear forwards',
              }}
            >
              {entry.text}
            </span>
          ))}
        </div>
      )}

      {/* Clickable stage to toggle play/pause & dismiss open panels */}
      <button
        type="button"
        aria-label={isPlaying ? '暂停播放' : '继续播放'}
        onClick={() => {
          if (activePanel !== 'none') {
            setActivePanel('none');
            return;
          }
          setIsPlaying((prev) => {
            const next = !prev;
            if (!next) onSaveProgress(buildProgress());
            return next;
          });
          revealControls();
        }}
        className="absolute inset-0 z-0 cursor-pointer bg-transparent"
      />

      {/* Quiet centered pause indicator */}
      {!isPlaying && activePanel === 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-opacity"
        >
          <Play className="ml-1 h-7 w-7 fill-current" />
        </div>
      )}

      {/* Playback Stats Overlay (shortcut I) */}
      {showStats && activeVersion && (
        <div className={`${POPOVER_BASE} fixed left-6 top-20 z-30 w-72 p-4 text-[12px]`}>
          <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-medium text-white">媒体信息</span>
            <span className="mdn-tabular text-[11px] text-white/45">
              {streamUrl ? '直连解码' : '演示管线'}
            </span>
          </div>
          <dl className="space-y-1.5 text-white/75">
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">节点</dt>
              <dd className="truncate">{activeVersion.serverName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">版本</dt>
              <dd className="truncate text-white/95">{activeVersion.label}</dd>
            </div>
            {streamLabel && (
              <div className="flex justify-between gap-3">
                <dt className="text-white/42">片源</dt>
                <dd className="truncate">{streamLabel}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">分辨率</dt>
              <dd className="mdn-tabular">{activeVersion.resolution}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">动态范围</dt>
              <dd>{activeVersion.hdr}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">编码</dt>
              <dd className="mdn-tabular">
                {activeVersion.videoCodec} · {activeVersion.bitrate}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">音轨</dt>
              <dd className="truncate">{activeVersion.audio}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/42">预设</dt>
              <dd>{HDR_PRESET_LABEL[hdrPreset]}</dd>
            </div>
            {customSubLabel && (
              <div className="flex justify-between gap-3">
                <dt className="text-white/42">字幕</dt>
                <dd className="truncate">{customSubLabel}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Top Bar — Ultra-Clean Cinema Header */}
      <div
        className={`relative z-20 flex items-center justify-between gap-4 bg-gradient-to-b from-black/78 via-black/32 to-transparent px-5 pb-12 pt-5 transition-opacity duration-300 sm:px-8 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={handleClose}
            aria-label="退出播放"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/[0.12] hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate font-[var(--mdn-font-display)] text-[16.5px] font-semibold tracking-[-0.01em] text-white">
              {item.title}
            </h2>
            <p className="truncate text-[12px] text-white/55">
              {currentEpisode
                ? `第 ${currentEpisode.number} 集 · ${currentEpisode.title}`
                : item.originalTitle}
              {streamLabel ? ` · ${streamLabel}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => togglePanel('url')}
              aria-label="挂片源"
              title="挂片源 / 本地视频"
              className={`${ICON_BTN} ${activePanel === 'url' ? 'bg-white text-[#111] hover:bg-white hover:text-[#111]' : ''}`}
            >
              {streamUrl ? <FileVideo className="h-4.5 w-4.5" /> : <Link2 className="h-4.5 w-4.5" />}
              {streamUrl && activePanel !== 'url' && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowStats((s) => !s)}
              aria-label="媒体信息"
              title="媒体信息 (I)"
              className={`${ICON_BTN} ${showStats ? 'bg-white text-[#111] hover:bg-white hover:text-[#111]' : ''}`}
            >
              <Activity className="h-4.5 w-4.5" />
            </button>

            {/* Direct Stream URL Popover anchored under source button */}
            {activePanel === 'url' && (
              <div className={`${POPOVER_BASE} absolute right-0 top-12 z-40 w-[min(320px,calc(100vw-32px))] p-4`}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13px] font-medium text-white">片源</span>
                  <button
                    type="button"
                    onClick={() => setActivePanel('none')}
                    aria-label="关闭"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-white/45 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadDirectUrl(urlDraft);
                  }}
                  className="space-y-2.5"
                >
                  <input
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder="MP4 / WebM 直链 URL"
                    className="h-9 w-full rounded-[10px] border border-white/[0.1] bg-white/[0.06] px-3 text-[12.5px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="submit"
                      className="h-9 rounded-[10px] bg-white text-[12.5px] font-semibold text-[#111] transition-transform hover:scale-[1.01]"
                    >
                      播放直链
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePanel('none');
                        videoInputRef.current?.click();
                      }}
                      className="h-9 rounded-[10px] bg-white/[0.08] text-[12.5px] font-medium text-white/88 hover:bg-white/[0.14]"
                    >
                      本地文件
                    </button>
                  </div>
                  {streamUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        clearStream();
                        setActivePanel('none');
                      }}
                      className="h-8 w-full rounded-[8px] text-[12px] text-white/50 hover:bg-white/[0.06] hover:text-white"
                    >
                      切回演示画面
                    </button>
                  )}
                </form>
              </div>
            )}
          </div>

          <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-white/15" />

          {/* Window Controls: Minimize / Maximize / Close */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleMinimize}
              aria-label="缩小到迷你播放器"
              title="缩小"
              className={ICON_BTN}
            >
              <Minus className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? '还原窗口' : '放大全屏'}
              title={isFullscreen ? '还原 (F)' : '放大 (F)'}
              className={ICON_BTN}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="关闭播放器"
              title="关闭 (Esc)"
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/82 transition-colors duration-150 hover:bg-[#E5484D]/85 hover:text-white active:scale-95"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Stream decode error banner */}
      {streamError && (
        <div className="relative z-20 mx-auto max-w-md rounded-full bg-black/75 px-4 py-1.5 text-[12px] text-white/80 backdrop-blur-md">
          {streamError}
        </div>
      )}

      {/* Auto-next episode countdown & Skip Intro/Outro */}
      {nextCountdown !== null && nextEpisode && (
        <div className={`${POPOVER_BASE} fixed bottom-28 right-5 z-30 w-72 p-4 sm:right-8`}>
          <p className="text-[11.5px] text-white/55">{nextCountdown} 秒后播放下一集</p>
          <p className="mt-1 truncate text-[14px] font-medium text-white">
            第 {nextEpisode.number} 集 · {nextEpisode.title}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchEpisode(episodeIndex + 1)}
              className="h-8.5 flex-1 rounded-[10px] bg-white text-[12.5px] font-semibold text-[#111]"
            >
              立即播放
            </button>
            <button
              type="button"
              onClick={() => setNextCountdown(null)}
              className="h-8.5 rounded-[10px] bg-white/[0.08] px-3.5 text-[12.5px] text-white/80 hover:bg-white/[0.14]"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {(showSkipIntro || showSkipOutro) && activePanel === 'none' && (
        <div className="fixed bottom-28 right-5 z-20 flex flex-col gap-2 sm:right-8">
          {showSkipIntro && (
            <button
              type="button"
              onClick={() => {
                seekTo(95);
                onNotify?.('已跳过片头');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[12.5px] font-semibold text-[#111] shadow-lg transition-transform hover:scale-[1.02]"
            >
              <span>跳过片头</span>
              <FastForward className="h-3.5 w-3.5" />
            </button>
          )}
          {showSkipOutro && (
            <button
              type="button"
              onClick={() => handleSwitchEpisode(episodeIndex + 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[12.5px] font-semibold text-[#111] shadow-lg transition-transform hover:scale-[1.02]"
            >
              <span>下一集</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Live subtitle overlay */}
      <div
        className={`pointer-events-none relative z-20 mx-auto max-w-3xl px-6 text-center transition-all duration-300 ${
          controlsVisible ? 'mb-3' : 'mb-10'
        }`}
      >
        {activeCue && (
          <div className="space-y-1">
            {(subtitleMode === 'zh' || subtitleMode === 'both') && activeCue.zh && (
              <p
                className="text-[19px] font-medium leading-snug text-white sm:text-[23px]"
                style={{ textShadow: '0 2px 10px rgba(0,0,0,0.92), 0 0 3px rgba(0,0,0,0.95)' }}
              >
                {activeCue.zh}
              </p>
            )}
            {(subtitleMode === 'en' || subtitleMode === 'both') && activeCue.en && (
              <p
                className="text-[14px] font-normal leading-snug text-white/85 sm:text-[16px]"
                style={{ textShadow: '0 2px 8px rgba(0,0,0,0.92), 0 0 2px rgba(0,0,0,0.95)' }}
              >
                {activeCue.en}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Cinema OSD Console — Single Scrubber + Clean Single-Row Controls */}
      <div
        className={`relative z-20 bg-gradient-to-t from-black/88 via-black/48 to-transparent px-5 pb-5 pt-14 transition-opacity duration-300 sm:px-8 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="relative mx-auto max-w-[1380px]">
          {/* Floating Contextual Popovers anchored cleanly above the right side of the OSD */}
          {activePanel === 'episodes' && episodes.length > 0 && (
            <div className={`${POPOVER_BASE} absolute bottom-[92px] right-0 z-40 max-h-[52vh] w-[min(300px,calc(100vw-40px))] overflow-y-auto p-3.5`}>
              <p className="mb-2 px-1 text-[12px] font-medium text-white/45">选集</p>
              <div className="space-y-1">
                {episodes.map((ep, idx) => (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => handleSwitchEpisode(idx)}
                    className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-[13px] transition-colors ${
                      idx === episodeIndex
                        ? 'bg-white font-semibold text-[#111]'
                        : 'text-white/82 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <span className="truncate">
                      {ep.number}. {ep.title}
                    </span>
                    <span className="mdn-tabular ml-2 shrink-0 text-[11px] opacity-55">
                      {formatTimecode(ep.durationSec)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activePanel === 'speed' && (
            <div className={`${POPOVER_BASE} absolute bottom-[92px] right-0 z-40 w-44 p-2 sm:right-20`}>
              <p className="mb-1.5 px-2.5 pt-1 text-[11.5px] font-medium text-white/45">倍速</p>
              <div className="space-y-0.5">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSpeed(s);
                      setActivePanel('none');
                    }}
                    className={`mdn-tabular flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors ${
                      speed === s
                        ? 'bg-white font-semibold text-[#111]'
                        : 'text-white/80 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <span>{s === 1 ? '正常' : `${s}x`}</span>
                    {s !== 1 && speed === s && <span className="text-[11px]">当前</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activePanel === 'subtitle' && (
            <div className={`${POPOVER_BASE} absolute bottom-[92px] right-0 z-40 w-[min(280px,calc(100vw-40px))] space-y-4 p-4 sm:right-12`}>
              <div>
                <p className="mb-2 text-[11.5px] font-medium text-white/45">字幕轨道</p>
                <div className="grid grid-cols-4 gap-1 rounded-[10px] bg-white/[0.06] p-1">
                  {SUB_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSubtitleMode(m)}
                      className={`h-7 rounded-[7px] text-[12px] font-medium transition-colors ${
                        subtitleMode === m
                          ? 'bg-white text-[#111]'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {SUB_MODE_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-white/45">时间偏移</span>
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec(0)}
                    className="mdn-tabular text-white/75 hover:text-white"
                  >
                    {subOffsetSec > 0 ? `+${subOffsetSec}s` : `${subOffsetSec}s`}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec((v) => Math.max(-10, Number((v - 0.5).toFixed(1))))}
                    className="h-8 rounded-[8px] bg-white/[0.06] text-[12px] text-white/82 hover:bg-white/[0.12]"
                  >
                    -0.5s
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec(0)}
                    className="h-8 rounded-[8px] bg-white/[0.06] text-[12px] text-white/65 hover:bg-white/[0.12] hover:text-white"
                  >
                    重置
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec((v) => Math.min(10, Number((v + 0.5).toFixed(1))))}
                    className="h-8 rounded-[8px] bg-white/[0.06] text-[12px] text-white/82 hover:bg-white/[0.12]"
                  >
                    +0.5s
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActivePanel('none');
                  subInputRef.current?.click();
                }}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] bg-white/[0.08] text-[12.5px] font-medium text-white/88 transition-colors hover:bg-white/[0.14]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="truncate">
                  {customSubLabel ? `已挂载 · ${customSubLabel}` : '加载外挂字幕 (.srt/.vtt)'}
                </span>
              </button>
            </div>
          )}

          {activePanel === 'settings' && (
            <div className={`${POPOVER_BASE} absolute bottom-[92px] right-0 z-40 w-[min(290px,calc(100vw-40px))] space-y-4 p-4 sm:right-6`}>
              <div>
                <p className="mb-2 text-[11.5px] font-medium text-white/45">画面比例</p>
                <div className="grid grid-cols-4 gap-1 rounded-[10px] bg-white/[0.06] p-1">
                  {ASPECT_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAspectMode(m)}
                      className={`h-7 rounded-[7px] text-[12px] font-medium transition-colors ${
                        aspectMode === m
                          ? 'bg-white text-[#111]'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {ASPECT_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11.5px] font-medium text-white/45">画质预设</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {HDR_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setHdrPreset(p)}
                      className={`h-8 rounded-[8px] text-[12px] font-medium transition-colors ${
                        hdrPreset === p
                          ? 'bg-white text-[#111]'
                          : 'bg-white/[0.06] text-white/78 hover:bg-white/[0.12] hover:text-white'
                      }`}
                    >
                      {HDR_PRESET_LABEL[p]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/[0.06] pt-3.5">
                <div className="mb-2 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-white/45">A-B 片段循环</span>
                  {abLoop.a !== null && (
                    <span className="mdn-tabular text-white/75">
                      {formatTimecode(abLoop.a)}
                      {abLoop.b !== null ? ` – ${formatTimecode(abLoop.b)}` : ' → …'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleAbLoopCycle}
                  className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors ${
                    abLoop.a !== null
                      ? 'bg-white text-[#111]'
                      : 'bg-white/[0.08] text-white/85 hover:bg-white/[0.14]'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  <span>
                    {abLoop.a === null
                      ? '设当前位置为 A 点'
                      : abLoop.b === null
                        ? '设当前位置为 B 点'
                        : '取消 A-B 循环'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {activePanel === 'danmaku' && (
            <div className={`${POPOVER_BASE} absolute bottom-[92px] right-0 z-40 w-[min(320px,calc(100vw-40px))] space-y-3 p-3.5 sm:right-10`}>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-white/60">弹幕</span>
                <button
                  type="button"
                  onClick={() => setDanmakuEnabled((prev) => !prev)}
                  className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition-colors ${
                    danmakuEnabled
                      ? 'bg-white text-[#111]'
                      : 'bg-white/[0.08] text-white/65 hover:text-white'
                  }`}
                >
                  {danmakuEnabled ? '已开启' : '已关闭'}
                </button>
              </div>
              <form onSubmit={handleSendDanmaku} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDanmakuColor((prev) => (prev === '#FFFFFF' ? '#F1D78A' : '#FFFFFF'))
                  }
                  aria-label="切换弹幕颜色"
                  title="切换白 / 暖金"
                  className="h-5 w-5 shrink-0 rounded-full ring-1 ring-white/35"
                  style={{ backgroundColor: danmakuColor }}
                />
                <input
                  type="text"
                  value={danmakuInput}
                  onChange={(e) => setDanmakuInput(e.target.value)}
                  placeholder="发一条弹幕…"
                  maxLength={42}
                  className="h-9 min-w-0 flex-1 rounded-[10px] border border-white/[0.1] bg-white/[0.06] px-3 text-[12.5px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="发送弹幕"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-[#111] transition-transform hover:scale-[1.03]"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* Row 1: Sleek Full-Width Scrubber with Hover Timecode & A-B Range */}
          <div
            ref={scrubRef}
            onMouseMove={handleScrubMove}
            onMouseLeave={() => setHoverTime(null)}
            className="group relative flex h-6 items-center"
          >
            {hoverTime && (
              <span
                aria-hidden="true"
                className="mdn-tabular pointer-events-none absolute -top-7 -translate-x-1/2 rounded-[6px] bg-black/82 px-2 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-md"
                style={{ left: `${Math.min(96, Math.max(4, hoverTime.pct))}%` }}
              >
                {formatTimecode(hoverTime.sec)}
              </span>
            )}

            {/* Track background */}
            <div className="pointer-events-none relative h-[3px] w-full overflow-visible rounded-full bg-white/22 transition-all duration-150 group-hover:h-[5px]">
              {/* A-B Loop Range Highlight */}
              {abStartPct !== null && abEndPct !== null && abEndPct > abStartPct && (
                <div
                  className="absolute inset-y-0 rounded-full bg-white/40"
                  style={{ left: `${abStartPct}%`, width: `${abEndPct - abStartPct}%` }}
                />
              )}
              {abStartPct !== null && (
                <span
                  className="absolute -top-1 h-3 w-[2px] rounded-full bg-white"
                  style={{ left: `${abStartPct}%` }}
                />
              )}
              {abEndPct !== null && (
                <span
                  className="absolute -top-1 h-3 w-[2px] rounded-full bg-white"
                  style={{ left: `${abEndPct}%` }}
                />
              )}
              {/* Played Fill */}
              <div
                className="h-full rounded-full bg-white"
                style={{ width: `${pct}%` }}
              />
              {/* Crisp Scrub Thumb (visible on hover) */}
              <span
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.55)] transition-transform duration-150 group-hover:scale-100"
                style={{ left: `${pct}%` }}
              />
            </div>

            <input
              type="range"
              aria-label="播放进度"
              min={0}
              max={durationSec}
              step={1}
              value={Math.min(positionSec, durationSec)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>

          {/* Row 2: Perfectly Balanced Single-Row Transport & Utility Controls */}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            {/* Left: Transport + Time + Volume */}
            <div className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying((prev) => {
                    const next = !prev;
                    if (!next) onSaveProgress(buildProgress());
                    return next;
                  });
                }}
                aria-label={isPlaying ? '暂停' : '播放'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/[0.12] active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="快退 10 秒"
                title="快退 10 秒 (←)"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/[0.12] hover:text-white active:scale-95 sm:flex"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="快进 10 秒"
                title="快进 10 秒 (→)"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/[0.12] hover:text-white active:scale-95 sm:flex"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              {episodes.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={episodeIndex <= 0}
                    onClick={() => handleSwitchEpisode(episodeIndex - 1)}
                    aria-label="上一集"
                    className={ICON_BTN}
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={episodeIndex >= episodes.length - 1}
                    onClick={() => handleSwitchEpisode(episodeIndex + 1)}
                    aria-label="下一集"
                    className={ICON_BTN}
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </>
              )}

              {/* Volume cluster */}
              <div className="group/vol ml-0.5 hidden items-center md:flex">
                <button
                  type="button"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? '取消静音' : '静音'}
                  className={ICON_BTN}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4.5 w-4.5" />
                  ) : (
                    <Volume2 className="h-4.5 w-4.5" />
                  )}
                </button>
                <div className="flex w-0 items-center overflow-hidden opacity-0 transition-all duration-200 group-hover/vol:ml-1 group-hover/vol:w-20 group-hover/vol:opacity-100 focus-within:ml-1 focus-within:w-20 focus-within:opacity-100">
                  <input
                    type="range"
                    aria-label="音量"
                    min={0}
                    max={1}
                    step={0.02}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      if (val > 0 && muted) setMuted(false);
                    }}
                    className="h-3 w-20 cursor-pointer appearance-none bg-transparent accent-white"
                    style={{
                      background: `linear-gradient(90deg, #FFFFFF ${volumePct}%, rgba(255,255,255,0.28) ${volumePct}%)`,
                      backgroundSize: '100% 3px',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                    }}
                  />
                </div>
              </div>

              {/* Clean inline timecode */}
              <span className="mdn-tabular ml-2 shrink-0 text-[12px] text-white/82">
                {formatTimecode(positionSec)}
                <span className="mx-1 text-white/35">/</span>
                <span className="text-white/50">{formatTimecode(durationSec)}</span>
              </span>
            </div>

            {/* Right: Compact Popover Triggers + Fullscreen */}
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              {episodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => togglePanel('episodes')}
                  aria-label="选集"
                  title="选集"
                  className={`${ICON_BTN} ${activePanel === 'episodes' ? 'bg-white text-[#111] hover:bg-white hover:text-[#111]' : ''}`}
                >
                  <ListVideo className="h-4.5 w-4.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => togglePanel('danmaku')}
                aria-label="弹幕"
                title="弹幕"
                className={`${ICON_BTN} ${activePanel === 'danmaku' ? 'bg-white text-[#111] hover:bg-white hover:text-[#111]' : ''}`}
              >
                <MessageSquareText className="h-4.5 w-4.5" />
                {danmakuEnabled && activePanel !== 'danmaku' && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </button>

              <button
                type="button"
                onClick={() => togglePanel('speed')}
                aria-label="倍速"
                title="倍速"
                className={`mdn-tabular flex h-9 shrink-0 items-center justify-center rounded-full px-2.5 text-[12.5px] font-medium transition-colors ${
                  activePanel === 'speed'
                    ? 'bg-white text-[#111]'
                    : 'text-white/85 hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                {speed}x
              </button>

              <button
                type="button"
                onClick={() => togglePanel('subtitle')}
                aria-label="字幕"
                title="字幕"
                className={`${ICON_BTN} ${activePanel === 'subtitle' ? 'bg-white text-[#111] hover:bg-white hover:text-[#111]' : ''}`}
              >
                <Subtitles className="h-4.5 w-4.5" />
                {hasSubActive && activePanel !== 'subtitle' && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </button>

              <button
                type="button"
                onClick={() => togglePanel('settings')}
                aria-label="画面与播放设置"
                title="画面与播放设置"
                className={`${ICON_BTN} ${activePanel === 'settings' ? 'bg-white text-[#111] hover:bg-white hover:text-[#111]' : ''}`}
              >
                <SlidersHorizontal className="h-4.5 w-4.5" />
                {hasAdvancedActive && activePanel !== 'settings' && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
                title="全屏 (F)"
                className={ICON_BTN}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
