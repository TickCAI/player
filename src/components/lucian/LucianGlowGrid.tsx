// Lucian UX/UI Prompt #228 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#228
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import './lucian-228.css';

export interface LucianGlowCardItem {
  key: string;
  active?: boolean;
  onClick: () => void;
  content: ReactNode;
}

interface LucianGlowGridProps {
  items: LucianGlowCardItem[];
  ariaLabel?: string;
}

export function LucianGlowGrid({ items, ariaLabel }: LucianGlowGridProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let p = { x: -500, y: -500 };
    let o = 0;
    let oT = 0;
    let raf = 0;
    let last = 0;

    const apply = () => {
      const rb = root.getBoundingClientRect();
      cardRefs.current.forEach((el) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const lx = p.x - (r.left - rb.left);
        const ly = p.y - (r.top - rb.top);
        el.style.setProperty('--cx', `${lx.toFixed(1)}px`);
        el.style.setProperty('--cy', `${ly.toFixed(1)}px`);
        el.style.setProperty('--o', o.toFixed(3));
        const inner = el.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.setProperty('--cx', `${(lx - 1.5).toFixed(1)}px`);
          inner.style.setProperty('--cy', `${(ly - 1.5).toFixed(1)}px`);
        }
      });
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      o += (oT - o) * (rm ? 1 : Math.min(1, dt * (oT ? 8 : 2.5)));
      apply();
      if (Math.abs(oT - o) > 0.005) raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const onMove = (e: PointerEvent) => {
      const b = root.getBoundingClientRect();
      p = { x: e.clientX - b.left, y: e.clientY - b.top };
      oT = 1;
      apply();
      kick();
    };

    const onLeave = () => {
      oT = 0;
      kick();
    };

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
    apply();

    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    };
  }, [items.length]);

  return (
    <div ref={rootRef} className="ux u228-grid" role="group" aria-label={ariaLabel}>
      {items.map((item, idx) => (
        <div
          key={item.key}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          className="u228-c"
          data-active={item.active ? 'true' : 'false'}
        >
          <button
            type="button"
            className="u228-in group h-[150px] sm:h-[180px]"
            onClick={item.onClick}
          >
            {item.content}
          </button>
        </div>
      ))}
    </div>
  );
}
