// Lucian UX/UI Prompt #007 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#007
import { useEffect, useId, useMemo, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { formatTimecode } from '../../utils/format';
import './lucian-007.css';

interface LucianWavePlayProps {
  playing: boolean;
  positionSec: number;
  durationSec: number;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  seed?: number;
}

const PLAY_PTS = [
  [[13, 8], [22.5, 13.6], [22.5, 26.4], [13, 32]],
  [[22.5, 13.6], [32, 20], [32, 20], [22.5, 26.4]],
];
const PAUSE_PTS = [
  [[11, 9], [17, 9], [17, 31], [11, 31]],
  [[23, 9], [29, 9], [29, 31], [23, 31]],
];

const BAR_COUNT = 44;

export function LucianWavePlay({
  playing,
  positionSec,
  durationSec,
  onTogglePlay,
  onSeek,
  seed = 1,
}: LucianWavePlayProps) {
  const gradId = useId().replace(/:/g, '');
  const polyLRef = useRef<SVGPolygonElement>(null);
  const polyRRef = useRef<SVGPolygonElement>(null);
  const shapeRef = useRef(playing ? 1 : 0);
  const waveRef = useRef<HTMLDivElement>(null);

  const bars = useMemo(() => {
    return Array.from({ length: BAR_COUNT }, (_, i) => {
      const h = 30 + Math.abs(Math.sin((i + seed * 3) * 0.9) * 46 + Math.sin((i + seed) * 0.37) * 24);
      return {
        h: Math.min(100, Math.round(h)),
        d: (i % 7) / 7,
      };
    });
  }, [seed]);

  useEffect(() => {
    const L = polyLRef.current;
    const R = polyRRef.current;
    if (!L || !R) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = (t: number) => {
      [L, R].forEach((poly, k) => {
        const pts = PLAY_PTS[k]
          .map((p, j) => {
            const q = PAUSE_PTS[k][j];
            return `${(p[0] + (q[0] - p[0]) * t).toFixed(2)},${(p[1] + (q[1] - p[1]) * t).toFixed(2)}`;
          })
          .join(' ');
        poly.setAttribute('points', pts);
      });
    };

    const to = playing ? 1 : 0;
    const from = shapeRef.current;
    const start = performance.now();
    const dur = rm ? 1 : 420;
    let raf = 0;

    const frame = (now: number) => {
      const x = Math.min(1, (now - start) / dur);
      const e = 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
      shapeRef.current = from + (to - from) * e;
      draw(shapeRef.current);
      if (x < 1) raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const progress = durationSec > 0 ? Math.max(0, Math.min(1, positionSec / durationSec)) : 0;
  const activeBars = Math.round(progress * BAR_COUNT);

  const seekByClientX = (clientX: number) => {
    const el = waveRef.current;
    if (!el || durationSec <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1)));
    onSeek(Math.round(ratio * durationSec));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    seekByClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      seekByClientX(e.clientX);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const deltaMap: Record<string, number> = {
      ArrowRight: 5,
      ArrowUp: 5,
      ArrowLeft: -5,
      ArrowDown: -5,
    };
    let delta = deltaMap[e.key] ?? 0;
    if (e.key === 'Home') delta = -durationSec;
    if (e.key === 'End') delta = durationSec;
    if (delta !== 0) {
      e.preventDefault();
      onSeek(Math.max(0, Math.min(durationSec, Math.round(positionSec + delta))));
    }
  };

  return (
    <div
      className={`ux u007${playing ? ' is-play' : ''}`}
      style={{ '--p': progress.toFixed(4) } as CSSProperties}
    >
      <div className="u007-disc">
        <svg className="u007-ring" viewBox="0 0 160 160" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F1D78A" />
              <stop offset="1" stopColor="#D4AF37" />
            </linearGradient>
          </defs>
          <circle className="u007-track" cx="80" cy="80" r="72" />
          <circle className="u007-arc" cx="80" cy="80" r="72" style={{ stroke: `url(#${gradId})` }} />
        </svg>
        <span className="u007-pulse" aria-hidden="true" />
        <button
          type="button"
          className="u007-btn"
          aria-label={playing ? '暂停原声' : '播放原声'}
          aria-pressed={playing}
          onClick={onTogglePlay}
        >
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <polygon ref={polyLRef} points="13,8 22.5,13.6 22.5,26.4 13,32" />
            <polygon ref={polyRRef} points="22.5,13.6 32,20 32,20 22.5,26.4" />
          </svg>
        </button>
      </div>

      <div
        ref={waveRef}
        className="u007-wave"
        role="slider"
        tabIndex={0}
        aria-label="原声播放进度"
        aria-valuemin={0}
        aria-valuemax={durationSec}
        aria-valuenow={Math.floor(positionSec)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
      >
        {bars.map((bar, idx) => (
          <i
            key={idx}
            className={idx < activeBars ? 'on' : undefined}
            style={{ '--h': bar.h, '--d': bar.d } as CSSProperties}
          />
        ))}
      </div>

      <div className="u007-time">
        <b>{formatTimecode(positionSec)}</b>
        <span>{formatTimecode(durationSec)}</span>
      </div>
    </div>
  );
}
