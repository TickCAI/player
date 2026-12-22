// Lucian UX/UI Prompt #471 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#471
import { useEffect, useRef } from 'react';
import './lucian-471.css';

interface LucianCommandKProps {
  label?: string;
  onTrigger: () => void;
}

export function LucianCommandK({ label = '搜索', onTrigger }: LucianCommandKProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const modRef = useRef<HTMLElement>(null);
  const keyRef = useRef<HTMLElement>(null);
  const ksRef = useRef<HTMLSpanElement>(null);
  const onTriggerRef = useRef(onTrigger);
  onTriggerRef.current = onTrigger;

  useEffect(() => {
    const root = rootRef.current;
    const b = btnRef.current;
    const mod = modRef.current;
    const key = keyRef.current;
    const ks = ksRef.current;
    if (!root || !b || !mod || !key || !ks) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const plat =
      (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
      navigator.platform ||
      navigator.userAgent ||
      '';
    const mac = /mac|iphone|ipad|ipod/i.test(plat);
    if (!mac) {
      mod.classList.add('is-wide');
      const t = mod.querySelector('.u471-t');
      if (t) t.textContent = 'Ctrl';
    }
    b.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');

    let hovered = false;
    let modHeld = false;
    let pressed = false;
    const timers: number[] = [];
    const capTimers = new WeakMap<HTMLElement, number>();
    const capAt = new WeakMap<HTMLElement, number>();
    let hitTimer = 0;

    const later = (fn: () => void, ms: number) => {
      const t = window.setTimeout(() => {
        if (root.isConnected) fn();
      }, ms);
      timers.push(t);
      return t;
    };

    const down = (cap: HTMLElement) => {
      cap.classList.add('is-down');
      capAt.set(cap, performance.now());
    };

    const up = (cap: HTMLElement) => {
      const left = 150 - (performance.now() - (capAt.get(cap) ?? 0));
      const prev = capTimers.get(cap);
      if (prev) window.clearTimeout(prev);
      if (left > 0) {
        capTimers.set(
          cap,
          later(() => cap.classList.remove('is-down'), left)
        );
      } else {
        cap.classList.remove('is-down');
      }
    };

    const answer = () => {
      const br = b.getBoundingClientRect();
      const kr = ks.getBoundingClientRect();
      if (br.width > 0 && kr.width > 0) {
        const sc = br.width / b.offsetWidth || 1;
        const rp = document.createElement('span');
        rp.className = 'u471-rp';
        rp.style.left = `${(kr.left + kr.width / 2 - br.left) / sc}px`;
        rp.style.top = `${(kr.top + kr.height / 2 - br.top) / sc}px`;
        b.appendChild(rp);
        later(() => rp.remove(), 800);
      }
      b.classList.remove('is-pop');
      void b.offsetWidth;
      b.classList.add('is-hit', 'is-pop');
      if (hitTimer) window.clearTimeout(hitTimer);
      hitTimer = later(() => b.classList.remove('is-hit'), 420);
      later(() => b.classList.remove('is-pop'), 600);
    };

    const chord = () => {
      key.classList.remove('is-ask');
      const wasHeld = mod.classList.contains('is-down');
      if (!wasHeld) down(mod);
      later(() => {
        down(key);
        answer();
        later(() => {
          up(key);
          if (!modHeld) up(mod);
        }, rm ? 120 : 170);
      }, wasHeld || rm ? 0 : 70);
    };

    const isMod = (e: KeyboardEvent) => e.key === 'Meta' || e.key === 'Control' || e.key === 'OS';

    const onKey = (e: KeyboardEvent) => {
      if (e.type === 'keydown') {
        if (isMod(e)) {
          if (!e.repeat) {
            modHeld = true;
            down(mod);
            key.classList.add('is-ask');
          }
          return;
        }
        if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K') && !e.altKey && !e.shiftKey) {
          if (!e.repeat) chord();
        }
      } else if (isMod(e)) {
        modHeld = false;
        key.classList.remove('is-ask');
        up(mod);
      }
    };

    const onDoc = (e: KeyboardEvent) => {
      if (root.contains(e.target as Node | null)) return;
      const a = document.activeElement as HTMLElement | null;
      if (a && !root.contains(a) && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) {
        return;
      }
      if (!hovered && !(e.type === 'keydown' && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') && !(e.type === 'keyup' && modHeld)) {
        return;
      }
      onKey(e);
    };

    const reset = () => {
      modHeld = false;
      hovered = false;
      key.classList.remove('is-ask');
      mod.classList.remove('is-down');
      key.classList.remove('is-down');
      b.classList.remove('is-down');
    };

    const onPointerEnter = () => {
      hovered = true;
    };
    const onPointerLeave = () => {
      hovered = false;
      if (modHeld) {
        modHeld = false;
        key.classList.remove('is-ask');
        up(mod);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pressed = true;
      b.classList.add('is-down');
      down(mod);
      later(() => {
        if (pressed) down(key);
      }, rm ? 0 : 50);
    };
    const release = () => {
      if (!pressed) return;
      pressed = false;
      b.classList.remove('is-down');
      up(key);
      later(() => {
        if (!modHeld) up(mod);
      }, rm ? 0 : 40);
    };
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) chord();
      else answer();
      onTriggerRef.current();
    };

    root.addEventListener('keydown', onKey);
    root.addEventListener('keyup', onKey);
    window.addEventListener('keydown', onDoc, true);
    window.addEventListener('keyup', onDoc, true);
    window.addEventListener('blur', reset);
    root.addEventListener('pointerenter', onPointerEnter);
    root.addEventListener('pointerleave', onPointerLeave);
    b.addEventListener('pointerdown', onPointerDown);
    b.addEventListener('pointerup', release);
    b.addEventListener('pointerleave', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('click', onClick);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      root.removeEventListener('keydown', onKey);
      root.removeEventListener('keyup', onKey);
      window.removeEventListener('keydown', onDoc, true);
      window.removeEventListener('keyup', onDoc, true);
      window.removeEventListener('blur', reset);
      root.removeEventListener('pointerenter', onPointerEnter);
      root.removeEventListener('pointerleave', onPointerLeave);
      b.removeEventListener('pointerdown', onPointerDown);
      b.removeEventListener('pointerup', release);
      b.removeEventListener('pointerleave', release);
      b.removeEventListener('pointercancel', release);
      b.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <div ref={rootRef} className="ux u471">
      <button ref={btnRef} type="button" className="u471-b" aria-label="搜索影视库 (⌘K)" title="搜索影视库 (⌘K)">
        <svg className="u471-ic" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 4.5 4.5" />
        </svg>
        <span className="u471-l">{label}</span>
        <span ref={ksRef} className="u471-ks" aria-hidden="true">
          <kbd ref={modRef} className="u471-k">
            <span className="u471-t">⌘</span>
          </kbd>
          <kbd ref={keyRef} className="u471-k">
            <span className="u471-t">K</span>
          </kbd>
        </span>
      </button>
    </div>
  );
}
