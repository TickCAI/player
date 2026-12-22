import React, { useMemo, useRef, useState } from 'react';
import {
  Disc3,
  Link2,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { MediaItem, MusicTrack } from '../types/media';
import { formatTimecode } from '../utils/format';
import { ArtworkFrame } from './ArtworkFrame';
import { LucianTabs } from './lucian/LucianTabs';
import { LucianWavePlay } from './lucian/LucianWavePlay';

interface MusicPageProps {
  tracks: MusicTrack[];
  catalog: MediaItem[];
  trackIndex: number;
  playing: boolean;
  positionSec: number;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onInspectMedia: (item: MediaItem) => void;
  onImportLocalAudio: (file: File) => void;
  onAddAudioUrl: (url: string, title?: string) => void;
  onRemoveTrack: (trackId: string) => void;
  onNotify: (msg: string, kind?: 'ok' | 'info' | 'err') => void;
}

const RIGHT_TABS = [
  { id: 'list' as const, label: '播放列表' },
  { id: 'lyrics' as const, label: '同步歌词' },
];

const FALLBACK_LYRICS = [
  { timeSec: 0, text: '♪ 器乐原声前奏 · Meridian 母带通道' },
  { timeSec: 18, text: '远方的轨道缓缓掠过黎明边缘' },
  { timeSec: 42, text: '胶片与银幕的微光在寂静中舒展' },
  { timeSec: 72, text: '支持点击左上角导入本地 MP3 / FLAC / WAV' },
  { timeSec: 108, text: '或粘贴音频直链实时试听与进度同步' },
  { timeSec: 148, text: '低频缓缓落定，弦乐随呼吸延展' },
  { timeSec: 192, text: '♪ 尾声余韵 · 纯净无损体验' },
];

export const MusicPage: React.FC<MusicPageProps> = ({
  tracks,
  catalog,
  trackIndex,
  playing,
  positionSec,
  onSelectTrack,
  onTogglePlay,
  onSeek,
  onPrev,
  onNext,
  onInspectMedia,
  onImportLocalAudio,
  onAddAudioUrl,
  onRemoveTrack,
  onNotify,
}) => {
  const [rightTab, setRightTab] = useState<'list' | 'lyrics'>('list');
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const track = tracks[trackIndex] ?? tracks[0];
  const linkedMedia = catalog.find((m) => m.id === track?.linkedMediaId);

  const lyrics = useMemo(
    () => (track?.lyrics && track.lyrics.length > 0 ? track.lyrics : FALLBACK_LYRICS),
    [track]
  );

  const activeLyricIdx = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (positionSec >= (lyrics[i]?.timeSec ?? 0)) idx = i;
      else break;
    }
    return idx;
  }, [lyrics, positionSec]);

  if (!track) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportLocalAudio(file);
    }
    e.target.value = '';
  };

  const handleSubmitUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlDraft.trim();
    if (!/^https?:\/\//i.test(cleaned)) {
      onNotify('请输入以 http:// 或 https:// 开头的音频直链', 'err');
      return;
    }
    onAddAudioUrl(cleaned, titleDraft.trim() || undefined);
    setUrlDraft('');
    setTitleDraft('');
    setUrlOpen(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-24 sm:px-8 sm:pt-28">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12.5px] font-medium tracking-[0.06em] text-[var(--mdn-gold-light)]">
            Lossless Soundtracks
          </p>
          <h1 className="mt-1.5 font-[var(--mdn-font-display)] text-[32px] font-bold tracking-[-0.03em] text-white sm:text-[40px]">
            原声音乐厅
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mdn-glass-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>导入音频</span>
          </button>
          <button
            type="button"
            onClick={() => setUrlOpen((v) => !v)}
            className="mdn-glass-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>音频直链</span>
          </button>
        </div>
      </div>

      {urlOpen && (
        <form
          onSubmit={handleSubmitUrl}
          className="mdn-glass-panel mdn-sheet-in mb-6 flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center"
        >
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://example.com/audio.mp3"
            className="h-10 min-w-0 flex-[2] rounded-[12px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder:text-white/35 focus:border-[var(--mdn-gold)] focus:outline-none"
          />
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="曲目标题（可选）"
            className="h-10 min-w-0 flex-1 rounded-[12px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder:text-white/35 focus:border-[var(--mdn-gold)] focus:outline-none"
          />
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="submit"
              className="h-10 rounded-full bg-white px-5 text-[13px] font-semibold text-[#111]"
            >
              加入播放
            </button>
            <button
              type="button"
              onClick={() => setUrlOpen(false)}
              aria-label="收起直链输入"
              className="mdn-glass-btn flex h-10 w-10 items-center justify-center rounded-full"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.15fr]">
        {/* Now Playing Vinyl / Glass Stage */}
        <section className="mdn-glass-panel mdn-aurora flex flex-col items-center justify-between rounded-[28px] p-8 text-center">
          <div className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
            <div
              className={`h-full w-full overflow-hidden rounded-full border-2 border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${
                playing ? 'animate-[spin_18s_linear_infinite]' : ''
              }`}
            >
              {linkedMedia ? (
                <ArtworkFrame item={linkedMedia} variant="poster" className="h-full w-full" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#18181b]">
                  <Disc3 className="h-16 w-16 text-white/30" />
                </div>
              )}
            </div>
            <span className="absolute h-10 w-10 rounded-full border border-white/35 bg-black/80 shadow-inner" />
          </div>

          <div className="mt-7 w-full max-w-md">
            <p className="mdn-tabular text-[11.5px] tracking-widest text-[var(--mdn-gold-light)]">
              {track.audioUrl ? `真实音频 · ${track.format}` : `模拟试听 · ${track.format}`}
            </p>
            <h2 className="mt-1.5 font-[var(--mdn-font-display)] text-[22px] font-bold text-white">
              {track.title}
            </h2>
            <p className="mt-1 text-[13.5px] text-white/65">
              {track.artist} · {track.album}
            </p>

            <div className="mt-4 flex flex-col items-center">
              <LucianWavePlay
                playing={playing}
                positionSec={positionSec}
                durationSec={track.durationSec}
                seed={trackIndex + 1}
                onTogglePlay={onTogglePlay}
                onSeek={onSeek}
              />

              <div className="mt-5 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="上一首"
                  className="mdn-glass-btn flex h-10 w-10 items-center justify-center rounded-full"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <span className="mdn-tabular text-[12px] text-white/45">
                  {trackIndex + 1} / {tracks.length}
                </span>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="下一首"
                  className="mdn-glass-btn flex h-10 w-10 items-center justify-center rounded-full"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Tracklist / Synced Lyrics */}
        <section className="mdn-glass-panel flex flex-col rounded-[28px] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-[var(--mdn-font-display)] text-[19px] font-semibold text-white">
              {rightTab === 'list' ? '播放列表' : '同步歌词'}
            </h3>
            <LucianTabs
              options={RIGHT_TABS}
              value={rightTab}
              onChange={setRightTab}
              ariaLabel="切换播放列表与歌词"
            />
          </div>

          {rightTab === 'list' ? (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {tracks.map((item, idx) => {
                const active = idx === trackIndex;
                const media = catalog.find((m) => m.id === item.linkedMediaId);
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3.5 rounded-[14px] px-3 py-3 transition-colors hover:bg-white/[0.06] ${
                      active ? 'bg-white/[0.07]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(idx)}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      <span className="mdn-tabular w-6 text-center text-[12.5px] text-white/45">
                        {active && playing ? '♪' : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[14.5px] font-medium ${
                            active ? 'text-[var(--mdn-gold-light)]' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-white/50">
                          {item.artist} · {item.album}
                        </p>
                      </div>
                    </button>

                    {media && (
                      <button
                        type="button"
                        onClick={() => onInspectMedia(media)}
                        className="hidden rounded-full bg-white/[0.08] px-3 py-1 text-[11.5px] text-white/75 transition-colors hover:bg-white/95 hover:text-[#111] sm:inline-block"
                      >
                        关联影片
                      </button>
                    )}

                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveTrack(item.id)}
                        aria-label={`移除曲目 ${item.title}`}
                        className="rounded-full p-1.5 text-white/45 hover:bg-[#FF453A]/20 hover:text-[#FF8B82]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <span className="mdn-tabular text-[12px] text-white/45">
                      {formatTimecode(item.durationSec)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mdn-no-scrollbar mt-5 flex max-h-[380px] flex-1 flex-col gap-3 overflow-y-auto px-2 py-4">
              {lyrics.map((line, i) => {
                const active = i === activeLyricIdx;
                return (
                  <button
                    key={`${line.timeSec}-${i}`}
                    type="button"
                    onClick={() => onSeek(line.timeSec)}
                    className={`rounded-[12px] px-3 py-2 text-left transition-all ${
                      active
                        ? 'scale-[1.01] bg-white/[0.08] text-[17px] font-semibold text-[var(--mdn-gold-light)]'
                        : 'text-[14.5px] text-white/45 hover:bg-white/[0.04] hover:text-white/80'
                    }`}
                  >
                    <span className="mdn-tabular mr-3 text-[11px] opacity-55">
                      {formatTimecode(line.timeSec)}
                    </span>
                    <span>{line.text}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
