// Lucian UX/UI Prompt #001 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#001
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, CSSProperties } from 'react';
import './lucian-001.css';

interface LucianLiquidButtonProps {
  label: ReactNode;
  doneLabel?: string;
  loadingLabel?: string;
  width?: number;
  height?: number;
  type?: 'button' | 'submit';
  onAction?: () => Promise<boolean | void> | boolean | void;
}

export function LucianLiquidButton({
  label,
  doneLabel = '已完成',
  loadingLabel = '处理中',
  width = 148,
  height = 40,
  type = 'button',
  onAction,
}: LucianLiquidButtonProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const magRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLSpanElement>(null);
  const timersRef = useRef<number[]>([]);
  const [state, setState] = useState<'idle' | 'load' | 'ok'>('idle');

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    const root = rootRef.current;
    const btn = btnRef.current;
    const mag = magRef.current;
    if (!root || !btn || !mag) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const onMove = (e: PointerEvent) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const pull = rm ? 0 : Math.max(0, 1 - Math.hypot(dx, dy) / 160);
      mag.style.translate = `${(dx * 0.16 * pull).toFixed(1)}px ${(dy * 0.16 * pull).toFixed(1)}px`;
      btn.style.setProperty('--mx', `${(((e.clientX - r.left) / (r.width || 1)) * 100).toFixed(1)}%`);
      btn.style.setProperty('--my', `${(((e.clientY - r.top) / (r.height || 1)) * 100).toFixed(1)}%`);
    };

    const onLeave = () => {
      mag.style.translate = '0px 0px';
    };

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
    return () => {
      clearTimers();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const handleClick = async () => {
    if (state === 'load') return;
    clearTimers();
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState('load');
    if (liveRef.current) liveRef.current.textContent = loadingLabel;

    let ok = true;
    const start = performance.now();
    try {
      const res = await onAction?.();
      if (res === false) ok = false;
    } catch {
      ok = false;
    }

    const elapsed = performance.now() - start;
    const minWait = rm ? 160 : 720;
    const remain = Math.max(0, minWait - elapsed);

    timersRef.current.push(
      window.setTimeout(() => {
        if (!rootRef.current?.isConnected) return;
        if (ok) {
          setState('ok');
          if (liveRef.current) liveRef.current.textContent = doneLabel;
          timersRef.current.push(
            window.setTimeout(() => {
              if (!rootRef.current?.isConnected) return;
              setState('idle');
              if (liveRef.current) liveRef.current.textContent = '';
            }, rm ? 1100 : 2200)
          );
        } else {
          setState('idle');
          if (liveRef.current) liveRef.current.textContent = '';
        }
      }, remain)
    );
  };

  return (
    <div
      ref={rootRef}
      className="ux u001"
      data-state={state}
      style={{ '--u001-w': `${width}px`, '--u001-h': `${height}px` } as CSSProperties}
    >
      <div ref={magRef} className="u001-mag">
        <button
          ref={btnRef}
          type={type}
          className="u001-btn"
          aria-busy={state === 'load' ? 'true' : undefined}
          onClick={handleClick}
        >
          <span className="u001-sheen" aria-hidden="true" />
          <span className="u001-txt">{label}</span>
          <span className="u001-spin" aria-hidden="true">
            <svg viewBox="0 0 30 30">
              <circle cx="15" cy="15" r="10" />
            </svg>
          </span>
          <span className="u001-done" aria-hidden="true">
            <b>
              <svg viewBox="0 0 16 16">
                <path d="M3.5 8.4l3 3 6-6.4" />
              </svg>
            </b>
            {doneLabel}
          </span>
        </button>
      </div>
      <span ref={liveRef} className="u001-live" aria-live="polite" />
    </div>
  );
}
