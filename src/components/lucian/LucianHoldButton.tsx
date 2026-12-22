// Lucian UX/UI Prompt #003 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#003
import { useEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import './lucian-003.css';

interface LucianHoldButtonProps {
  label: string;
  holdDurationMs?: number;
  onConfirm: () => void;
}

export function LucianHoldButton({
  label,
  holdDurationMs = 1100,
  onConfirm,
}: LucianHoldButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const stateRef = useRef({ p: 0, raf: 0, last: 0, holding: false });
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  const setProgress = (v: number) => {
    stateRef.current.p = v;
    btnRef.current?.style.setProperty('--p', v.toFixed(4));
  };

  const stopLoop = () => {
    if (stateRef.current.raf) {
      cancelAnimationFrame(stateRef.current.raf);
      stateRef.current.raf = 0;
    }
    stateRef.current.last = 0;
  };

  const tick = (now: number) => {
    const btn = btnRef.current;
    if (!btn) {
      stopLoop();
      return;
    }
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = stateRef.current;
    const dt = now - (s.last || now);
    s.last = now;

    if (s.holding) {
      setProgress(Math.min(1, s.p + dt / holdDurationMs));
    } else {
      setProgress(Math.max(0, s.p - dt / (holdDurationMs / 2.4)));
    }
    btn.style.setProperty('--shake', s.holding && s.p > 0.55 && !rm ? 'running' : 'paused');

    if (s.p >= 1 && s.holding) {
      s.holding = false;
      btn.classList.remove('is-holding');
      setProgress(0);
      stopLoop();
      onConfirmRef.current();
      return;
    }

    if (s.holding || s.p > 0) {
      s.raf = requestAnimationFrame(tick);
    } else {
      stopLoop();
    }
  };

  const startHold = () => {
    const s = stateRef.current;
    s.holding = true;
    btnRef.current?.classList.add('is-holding');
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(tick);
    }
  };

  const stopHold = () => {
    const s = stateRef.current;
    s.holding = false;
    btnRef.current?.classList.remove('is-holding');
    if (!s.raf && s.p > 0) {
      s.raf = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    return () => stopLoop();
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button === 0) {
      e.currentTarget.setPointerCapture(e.pointerId);
      startHold();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) startHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') stopHold();
  };

  const trashSvg = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 7h15M9.5 7V4.8h5V7M7 7l.8 12.2h8.4L17 7" />
    </svg>
  );

  return (
    <button
      ref={btnRef}
      type="button"
      className="ux u003-btn"
      aria-label={`长按确认：${label}`}
      onPointerDown={handlePointerDown}
      onPointerUp={stopHold}
      onPointerCancel={stopHold}
      onLostPointerCapture={stopHold}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={stopHold}
      onClick={(e) => e.preventDefault()}
    >
      <span className="u003-lab">
        {trashSvg}
        {label}
      </span>
      <span className="u003-lab u003-fill" aria-hidden="true">
        {trashSvg}
        {label}
      </span>
    </button>
  );
}
