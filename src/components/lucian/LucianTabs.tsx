// Lucian UX/UI Prompt #416 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#416
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import './lucian-416.css';

export interface LucianTabOption<T extends string> {
  id: T;
  label: string;
}

interface LucianTabsProps<T extends string> {
  options: ReadonlyArray<LucianTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function LucianTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: LucianTabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prevIdxRef = useRef<number>(Math.max(0, options.findIndex((o) => o.id === value)));
  const mountedRef = useRef(false);

  const activeIdx = Math.max(0, options.findIndex((o) => o.id === value));

  const placeThumb = (idx: number, dir: number, instant: boolean) => {
    const tl = listRef.current;
    const th = thumbRef.current;
    const btn = tabRefs.current[idx];
    if (!tl || !th || !btn) return;
    if (instant) {
      th.style.transition = 'none';
    } else {
      th.style.setProperty('--tl', dir > 0 ? '.62s' : '.38s');
      th.style.setProperty('--tr', dir > 0 ? '.38s' : '.62s');
    }
    th.style.setProperty('--l', `${btn.offsetLeft}px`);
    th.style.setProperty('--r', `${Math.max(4, tl.scrollWidth - btn.offsetLeft - btn.offsetWidth)}px`);
    if (instant) {
      void th.offsetWidth;
      th.style.transition = '';
    }
  };

  useLayoutEffect(() => {
    const dir = activeIdx >= prevIdxRef.current ? 1 : -1;
    placeThumb(activeIdx, dir, !mountedRef.current);
    prevIdxRef.current = activeIdx;
    mountedRef.current = true;
  }, [activeIdx, options.length]);

  useEffect(() => {
    const onResize = () => placeThumb(activeIdx, 1, true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeIdx]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = options.length;
    if (n === 0) return;
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = (activeIdx + 1) % n;
    else if (e.key === 'ArrowLeft') next = (activeIdx - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === null) return;
    e.preventDefault();
    const target = options[next];
    if (target) {
      onChange(target.id);
      tabRefs.current[next]?.focus({ preventScroll: true });
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`ux u416-tl ${className}`}
    >
      <span ref={thumbRef} className="u416-th" aria-hidden="true" />
      {options.map((opt, i) => {
        const selected = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="u416-tab"
            onClick={() => onChange(opt.id)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
