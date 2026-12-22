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
  Monitor,
  Pause,
  PictureInPicture2,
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

const SPEEDS = [0.5, 1, 1.25, 1.5, 2] as const;
const SUB_MODE_LABEL: Record<SubtitleMode, string> = {
  zh: '中文',
  both: '双语',
  en: 'English',
  off: '关闭',
};
const SUB_MODES: SubtitleMode[] = ['zh', 'both', 'en', 'off'];

const DANMAKU_LANE_SETS: Record<AppSettings['danmakuArea'], number[]> = {
  top: [12, 20, 28],
  half: [14, 23, 32, 41, 50],
  full: [12, 22, 34, 46, 58, 70, 80],
};

const HDR_PRESET_LABEL: Record<AppSettings['hdrPreset'], string> = {
  standard: '标准',
  'hdr-enhance': 'HDR增强',
  'dovi-fix': '杜比修复',
  anime: '动漫锐化',
};
const HDR_PRESETS: AppSettings['hdrPreset'][] = ['standard', 'hdr-enhance', 'dovi-fix', 'anime'];

type AspectMode = 'contain' | 'cover' | '16/9' | '21/9';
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
  const [showUrlPopover, setShowUrlPopover] = useState(false);
  const [urlDraft, setUrlDraft] = useState(initialStreamUrl ?? '');

  const [customCues, setCustomCues] = useState<SubtitleCue[] | null>(null);
  const [customSubLabel, setCustomSubLabel] = useState<string | null>(null);

  const baseDurationSec = currentEpisode?.durationSec ?? item.durationSec;
  const durationSec = streamUrl && videoDuration && videoDuration > 0 ? videoDuration : baseDurationSec;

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
  const [abLoop, setAbLoop] = useState<{ a: number | null; b: number | null }>({ a: null, b: null });
  const [hdrPreset, setHdrPreset] = useState<AppSettings['hdrPreset']>(settings.hdrPreset);
  const [danmakuEnabled, setDanmakuEnabled] = useState(settings.danmakuDefaultOn);
  const [danmakuInput, setDanmakuInput] = useState('');
  const [danmakuColor, setDanmakuColor] = useState<'#FFFFFF' | '#F1D78A'>('#FFFFFF');
  const [danmakuItems, setDanmakuItems] = useState<DanmakuEntry[]>([]);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [showEpDrawer, setShowEpDrawer] = useState(false);
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);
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

  posRef.current = positionSec;
  epRef.current = currentEpisode?.id;
  durRef.current = durationSec;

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
      setDanmakuItems((prev) => [...prev.slice(-14), { id, text, lane, color, createdAt: Date.now() }]);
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
    if (isPlaying) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3600);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    } else {
      revealControls();
    }
  }, [isPlaying, revealControls]);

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
      setShowEpDrawer(false);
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
      setShowUrlPopover(false);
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
        if (showUrlPopover) {
          setShowUrlPopover(false);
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
    showUrlPopover,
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

  const pct = progressPercent(positionSec, durationSec);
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
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-player)] flex flex-col justify-between overflow-hidden bg-black text-[var(--mdn-text)] select-none"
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

      {/* Real HTML5 Video or animated cinema backdrop */}
      <div className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden bg-black ${filterClass}`}>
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
              if (initialPositionSec > 0 && initialPositionSec < vid.duration - 2 && !objectUrlRef.current) {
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
            className={`h-full w-full transition-transform duration-700 ${
              isPlaying ? 'scale-100 opacity-92' : 'scale-[0.99] opacity-65'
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
                'radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.55) 78%, rgba(0,0,0,0.88) 100%)',
            }}
          />
        )}
      </div>

      {/* Drag & drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md">
          <div className="flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-[var(--mdn-gold)]/80 bg-black/45 px-10 py-8 text-center">
            <Upload className="h-10 w-10 text-[var(--mdn-gold-light)]" />
            <p className="text-[18px] font-semibold text-white">松开以挂载本地媒体或外挂字幕</p>
            <p className="text-[13px] text-white/60">支持 MP4 / WebM / MOV 视频与 .SRT / .VTT 字幕</p>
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

      {/* Direct Stream URL popover */}
      {showUrlPopover && (
        <div className="mdn-glass-panel mdn-sheet-in fixed right-6 top-20 z-40 w-[min(360px,calc(100vw-32px))] rounded-[20px] p-4">
          <div className="flex items-center justify-between">
            <p className="text-[13.5px] font-semibold text-white">加载直连视频流 / 本地文件</p>
            <button
              type="button"
              onClick={() => setShowUrlPopover(false)}
              aria-label="关闭"
              className="rounded-full p-1 text-white/55 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadDirectUrl(urlDraft);
            }}
            className="mt-3 space-y-2.5"
          >
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="输入 MP4 / WebM 直链 URL…"
              className="w-full rounded-[12px] border border-white/15 bg-black/45 px-3 py-2 text-[12.5px] text-white placeholder:text-white/40 focus:border-[var(--mdn-gold)] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="flex-1 rounded-full bg-white/95 px-3.5 py-2 text-[12.5px] font-semibold text-[#111] transition-transform hover:scale-[1.01]"
              >
                播放直链
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUrlPopover(false);
                  videoInputRef.current?.click();
                }}
                className="mdn-glass-btn flex-1 rounded-full px-3.5 py-2 text-[12.5px] font-medium"
              >
                选择本地视频
              </button>
            </div>
            {streamUrl && (
              <button
                type="button"
                onClick={() => {
                  clearStream();
                  setShowUrlPopover(false);
                }}
                className="w-full rounded-full border border-white/12 py-1.5 text-[12px] text-white/65 hover:bg-white/10 hover:text-white"
              >
                断开当前视频并回到演示舞台
              </button>
            )}
          </form>
        </div>
      )}

      {/* Playback Stats Overlay (shortcut I) */}
      {showStats && activeVersion && (
        <div className="mdn-glass-panel fixed left-6 top-20 z-30 w-76 rounded-[18px] p-4 text-[12px]">
          <p className="mb-2.5 flex items-center justify-between font-semibold text-[var(--mdn-gold-light)]">
            <span>播放统计信息</span>
            <span className="mdn-tabular text-white/55">
              {streamUrl ? 'HTML5 解码' : 'HW 演示管线'}
            </span>
          </p>
          <dl className="space-y-1.5 text-white/80">
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">源节点</dt>
              <dd className="truncate">{activeVersion.serverName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">所选版本</dt>
              <dd className="truncate text-[var(--mdn-gold-light)]">{activeVersion.label}</dd>
            </div>
            {streamLabel && (
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">真实片源</dt>
                <dd className="truncate">{streamLabel}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">分辨率</dt>
              <dd className="mdn-tabular">{activeVersion.resolution}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">动态范围</dt>
              <dd>{activeVersion.hdr}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">编码 / 码率</dt>
              <dd className="mdn-tabular">
                {activeVersion.videoCodec} · {activeVersion.bitrate}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">音轨</dt>
              <dd className="truncate">{activeVersion.audio}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-white/45">画质预设</dt>
              <dd className="text-[var(--mdn-gold-light)]">{HDR_PRESET_LABEL[hdrPreset]}</dd>
            </div>
            {customSubLabel && (
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">外挂字幕</dt>
                <dd className="truncate">{customSubLabel}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Episode Quick Drawer */}
      {showEpDrawer && episodes.length > 0 && (
        <div className="mdn-glass-panel mdn-sheet-in fixed bottom-28 right-6 z-30 max-h-[56vh] w-80 overflow-y-auto rounded-[20px] p-4">
          <p className="mb-3 text-[13.5px] font-semibold text-white">快速选集</p>
          <div className="space-y-1.5">
            {episodes.map((ep, idx) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleSwitchEpisode(idx)}
                className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-left text-[13px] transition-colors ${
                  idx === episodeIndex
                    ? 'bg-white/95 font-semibold text-[#111]'
                    : 'bg-white/[0.06] text-white/85 hover:bg-white/[0.14]'
                }`}
              >
                <span className="truncate">
                  第 {ep.number} 集 · {ep.title}
                </span>
                <span className="mdn-tabular ml-2 shrink-0 text-[11px] opacity-65">
                  {formatTimecode(ep.durationSec)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Auto-next episode 8s countdown card */}
      {nextCountdown !== null && nextEpisode && (
        <div className="mdn-glass-panel mdn-sheet-in fixed bottom-32 right-6 z-30 w-80 rounded-[20px] p-4">
          <p className="text-[11.5px] font-medium tracking-wide text-[var(--mdn-gold-light)]">
            {nextCountdown} 秒后自动连播下一集
          </p>
          <p className="mt-1 truncate text-[14.5px] font-semibold text-white">
            第 {nextEpisode.number} 集 · {nextEpisode.title}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchEpisode(episodeIndex + 1)}
              className="flex-1 rounded-full bg-white/95 py-2 text-[12.5px] font-semibold text-[#111]"
            >
              立即播放
            </button>
            <button
              type="button"
              onClick={() => setNextCountdown(null)}
              className="mdn-glass-btn rounded-full px-4 py-2 text-[12.5px]"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Skip Intro / Skip Outro Floating Buttons */}
      {(showSkipIntro || showSkipOutro) && (
        <div className="fixed bottom-32 right-6 z-20 flex flex-col gap-2">
          {showSkipIntro && (
            <button
              type="button"
              onClick={() => {
                seekTo(95);
                onNotify?.('已跳过片头');
              }}
              className="mdn-glass-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold"
            >
              <span>跳过片头</span>
              <FastForward className="h-3.5 w-3.5" />
            </button>
          )}
          {showSkipOutro && (
            <button
              type="button"
              onClick={() => handleSwitchEpisode(episodeIndex + 1)}
              className="mdn-glass-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold"
            >
              <span>跳过片尾 · 下一集</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Clickable stage to toggle play/pause */}
      <button
        type="button"
        aria-label={isPlaying ? '暂停播放' : '继续播放'}
        onClick={() => {
          setIsPlaying((prev) => {
            const next = !prev;
            if (!next) onSaveProgress(buildProgress());
            return next;
          });
          revealControls();
        }}
        className="absolute inset-0 z-0 cursor-pointer bg-transparent"
      />

      {/* Top chrome */}
      <div
        className={`relative z-20 flex items-center justify-between gap-4 bg-gradient-to-b from-black/85 via-black/45 to-transparent px-5 pb-10 pt-5 transition-opacity duration-300 sm:px-8 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={handleClose}
            aria-label="退出播放"
            className="mdn-glass-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate font-[var(--mdn-font-display)] text-[17px] font-semibold text-white">
              {item.title}
            </h2>
            <p className="truncate text-[12.5px] text-white/65">
              {currentEpisode
                ? `第 ${currentEpisode.number} 集 · ${currentEpisode.title}`
                : `${item.originalTitle} · ${activeVersion?.label ?? item.format}`}
              {streamLabel ? ` · ${streamLabel}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Local video / direct URL button */}
          <button
            type="button"
            onClick={() => setShowUrlPopover((v) => !v)}
            aria-label="加载本地视频或直链"
            title="挂载本地视频文件或 MP4/WebM 直链"
            className={`mdn-glass-btn hidden h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium sm:inline-flex ${
              streamUrl ? '!border-[var(--mdn-gold)]/55 !text-[var(--mdn-gold-light)]' : ''
            }`}
          >
            {streamUrl ? <FileVideo className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            <span>{streamUrl ? '换源' : '挂片源'}</span>
          </button>

          {/* Speed pills */}
          <div className="hidden items-center gap-0.5 rounded-full border border-[var(--mdn-border-2)] bg-black/45 p-1 backdrop-blur-md md:flex">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`mdn-tabular min-h-[28px] rounded-full px-2.5 text-[12px] font-medium transition-colors ${
                  speed === s
                    ? 'bg-white/95 text-[#111]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Aspect ratio cycle */}
          <button
            type="button"
            onClick={() => {
              const next = ASPECT_MODES[(ASPECT_MODES.indexOf(aspectMode) + 1) % ASPECT_MODES.length];
              if (next) {
                setAspectMode(next);
                onNotify?.(`画面比例：${ASPECT_LABEL[next]}`);
              }
            }}
            title="切换画面比例"
            className="mdn-glass-btn hidden h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium lg:inline-flex"
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>{ASPECT_LABEL[aspectMode]}</span>
          </button>

          {/* HDR preset cycle */}
          <button
            type="button"
            onClick={() => {
              const next = HDR_PRESETS[(HDR_PRESETS.indexOf(hdrPreset) + 1) % HDR_PRESETS.length];
              if (next) {
                setHdrPreset(next);
                onNotify?.(`画质预设：${HDR_PRESET_LABEL[next]}`);
              }
            }}
            title="切换 HDR/画质预设"
            className="mdn-glass-btn hidden h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium sm:inline-flex"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{HDR_PRESET_LABEL[hdrPreset]}</span>
          </button>

          {/* Stats toggle */}
          <button
            type="button"
            onClick={() => setShowStats((s) => !s)}
            aria-label="播放统计信息"
            title="统计信息 (I)"
            className={`mdn-glass-btn flex h-10 w-10 items-center justify-center rounded-full ${
              showStats ? '!bg-white/95 !text-[#111]' : ''
            }`}
          >
            <Activity className="h-4 w-4" />
          </button>

          {/* Minimize to Dynamic Island */}
          <button
            type="button"
            onClick={() => onMinimize(buildProgress())}
            aria-label="收起至灵动岛"
            title="收起至底部灵动岛迷你播放器"
            className="mdn-glass-btn flex h-10 w-10 items-center justify-center rounded-full"
          >
            <PictureInPicture2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
            className="mdn-glass-btn flex h-10 w-10 items-center justify-center rounded-full"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Stream decode error banner */}
      {streamError && (
        <div className="relative z-20 mx-auto max-w-md rounded-full border border-amber-300/35 bg-black/75 px-4 py-1.5 text-[12px] text-amber-200 backdrop-blur-md">
          {streamError}
        </div>
      )}

      {/* Live subtitle overlay */}
      <div
        className={`pointer-events-none relative z-20 mx-auto max-w-3xl px-6 text-center transition-all duration-300 ${
          controlsVisible ? 'mb-2' : 'mb-10'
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

      {/* Bottom controls console */}
      <div
        className={`relative z-20 bg-gradient-to-t from-black/92 via-black/68 to-transparent px-5 pb-6 pt-10 transition-opacity duration-300 sm:px-8 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="mx-auto max-w-5xl space-y-3.5">
          {/* Scrubber row */}
          <div className="flex items-center gap-3.5">
            <span className="mdn-tabular w-14 shrink-0 text-right text-[12px] text-white/80">
              {formatTimecode(positionSec)}
            </span>
            <input
              type="range"
              aria-label="播放进度"
              min={0}
              max={durationSec}
              step={1}
              value={Math.min(positionSec, durationSec)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="mdn-range h-4 w-full"
              style={{
                background: `linear-gradient(90deg, var(--mdn-gold) ${pct}%, rgba(255,255,255,0.22) ${pct}%)`,
                backgroundSize: '100% 4px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
              }}
            />
            <span className="mdn-tabular w-14 shrink-0 text-[12px] text-white/55">
              {formatTimecode(durationSec)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-2.5">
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
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#111] shadow-[0_6px_18px_rgba(0,0,0,0.4)] transition-transform hover:scale-105 active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-4.5 w-4.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="快退 10 秒"
                className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="快进 10 秒"
                className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              {episodes.length > 1 && (
                <div className="ml-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={episodeIndex <= 0}
                    onClick={() => handleSwitchEpisode(episodeIndex - 1)}
                    aria-label="上一集"
                    className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-35"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={episodeIndex >= episodes.length - 1}
                    onClick={() => handleSwitchEpisode(episodeIndex + 1)}
                    aria-label="下一集"
                    className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-35"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEpDrawer((v) => !v)}
                    aria-label="选集列表"
                    className={`mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full ${
                      showEpDrawer ? '!bg-white/95 !text-[#111]' : ''
                    }`}
                  >
                    <ListVideo className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="ml-2 hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? '取消静音' : '静音'}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:text-white"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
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
                  className="mdn-range h-4 w-20"
                  style={{
                    background: `linear-gradient(90deg, #FFFFFF ${volumePct}%, rgba(255,255,255,0.25) ${volumePct}%)`,
                    backgroundSize: '100% 3px',
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'center',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={handleSendDanmaku}
                className="flex items-center gap-1.5 rounded-full border border-[var(--mdn-border-2)] bg-black/50 py-1 pl-3 pr-1 backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() =>
                    setDanmakuColor((prev) => (prev === '#FFFFFF' ? '#F1D78A' : '#FFFFFF'))
                  }
                  aria-label={danmakuColor === '#F1D78A' ? '切换为白色弹幕' : '切换为金色弹幕'}
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                  style={{ backgroundColor: danmakuColor }}
                />
                <input
                  type="text"
                  value={danmakuInput}
                  onChange={(e) => setDanmakuInput(e.target.value)}
                  placeholder="发一条弹幕…"
                  maxLength={42}
                  className="w-28 bg-transparent text-[12.5px] text-white placeholder:text-white/45 focus:outline-none sm:w-36"
                />
                <button
                  type="submit"
                  aria-label="发送弹幕"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--mdn-gold)] text-[#111]"
                >
                  <Send className="h-3 w-3" />
                </button>
              </form>

              <button
                type="button"
                onClick={() => setDanmakuEnabled((prev) => !prev)}
                aria-pressed={danmakuEnabled}
                className={`mdn-glass-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium ${
                  danmakuEnabled ? '!border-[var(--mdn-gold)]/55 !text-[var(--mdn-gold-light)]' : ''
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                <span>{danmakuEnabled ? '弹幕开' : '弹幕关'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (abLoop.a === null) {
                    setAbLoop({ a: positionSec, b: null });
                    onNotify?.(`已设 A 点：${formatTimecode(positionSec)}`);
                  } else if (abLoop.b === null) {
                    if (positionSec <= abLoop.a + 1) {
                      onNotify?.('B 点需晚于 A 点至少 1 秒');
                    } else {
                      setAbLoop({ a: abLoop.a, b: positionSec });
                      onNotify?.(`已开启 A-B 循环（${formatTimecode(abLoop.a)} - ${formatTimecode(positionSec)}）`);
                    }
                  } else {
                    setAbLoop({ a: null, b: null });
                    onNotify?.('已取消 A-B 循环');
                  }
                }}
                title="A-B 片段循环"
                className={`mdn-glass-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-[12px] font-medium ${
                  abLoop.a !== null ? '!border-[var(--mdn-gold)]/55 !text-[var(--mdn-gold-light)]' : ''
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>
                  {abLoop.a === null ? 'A-B' : abLoop.b === null ? '设 B' : '清 A-B'}
                </span>
              </button>

              {subtitleMode !== 'off' && (
                <div className="mdn-glass hidden h-[38px] items-center rounded-full px-1 text-[11.5px] sm:inline-flex">
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec((v) => Math.max(-10, Number((v - 0.5).toFixed(1))))}
                    aria-label="字幕提前 0.5 秒"
                    className="px-2 text-white/75 hover:text-white"
                  >
                    -0.5
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec(0)}
                    title="点击重置字幕时间偏移"
                    className="mdn-tabular px-1 font-medium text-[var(--mdn-gold-light)]"
                  >
                    {subOffsetSec > 0 ? `+${subOffsetSec}s` : `${subOffsetSec}s`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubOffsetSec((v) => Math.min(10, Number((v + 0.5).toFixed(1))))}
                    aria-label="字幕延后 0.5 秒"
                    className="px-2 text-white/75 hover:text-white"
                  >
                    +0.5
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const next = SUB_MODES[(SUB_MODES.indexOf(subtitleMode) + 1) % SUB_MODES.length];
                  if (next) setSubtitleMode(next);
                }}
                className="mdn-glass-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium"
              >
                <Subtitles className="h-3.5 w-3.5" />
                <span>{SUB_MODE_LABEL[subtitleMode]}</span>
              </button>

              <button
                type="button"
                onClick={() => subInputRef.current?.click()}
                title="加载本地 .srt / .vtt 外挂字幕"
                aria-label="挂载外挂字幕"
                className={`mdn-glass-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 text-[12px] font-medium ${
                  customSubLabel ? '!border-[var(--mdn-gold)]/55 !text-[var(--mdn-gold-light)]' : ''
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{customSubLabel ? '已挂字幕' : '外挂字幕'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
