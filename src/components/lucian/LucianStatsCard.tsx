// Lucian UX/UI Prompt #426 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#426
import { useEffect, useRef } from 'react';
import './lucian-426.css';

export interface LucianStatItem {
  value: string;
  label: string;
}

interface LucianStatsCardProps {
  stats: LucianStatItem[];
}

const DIGITS = '01234567890123456789'.split('');

export function LucianStatsCard({ stats }: LucianStatsCardProps) {
  const rootRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cols = Array.from(root.querySelectorAll<HTMLElement>('.u426-col > span'));

    const rollAll = (fromZero: boolean) => {
      cols.forEach((c) => {
        const d = Number(c.dataset.d ?? 0);
        c.style.transition = 'none';
        c.style.setProperty('--d', String(fromZero ? 0 : d));
      });
      void root.offsetWidth;
      cols.forEach((c) => {
        const d = Number(c.dataset.d ?? 0);
        c.style.transition = '';
        c.style.setProperty('--d', String(d + 10));
      });
    };

    if (rm) {
      cols.forEach((c) => {
        c.style.setProperty('--d', String(Number(c.dataset.d ?? 0) + 10));
      });
      return;
    }

    const timer = window.setTimeout(() => rollAll(true), 60);
    return () => window.clearTimeout(timer);
  }, [stats]);

  const handleReplay = (idx: number) => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const li = root.children[idx] as HTMLElement | undefined;
    if (!li) return;
    const cols = Array.from(li.querySelectorAll<HTMLElement>('.u426-col > span'));
    cols.forEach((c) => {
      const d = Number(c.dataset.d ?? 0);
      c.style.transition = 'none';
      c.style.setProperty('--d', String(d));
    });
    void li.offsetWidth;
    cols.forEach((c) => {
      const d = Number(c.dataset.d ?? 0);
      c.style.transition = '';
      c.style.setProperty('--d', String(d + 10));
    });
  };

  return (
    <ul ref={rootRef} className="ux u426-cd">
      {stats.map((stat, idx) => {
        let digitIdx = 0;
        return (
          <li
            key={stat.label}
            className="u426-c"
            aria-label={`${stat.value} ${stat.label}`}
            onPointerEnter={() => handleReplay(idx)}
          >
            <span className="u426-n" aria-hidden="true">
              {stat.value.split('').map((ch, ci) => {
                if (/\d/.test(ch)) {
                  const k = digitIdx++;
                  return (
                    <span key={ci} className="u426-col">
                      <span data-d={ch} style={{ '--k': k } as React.CSSProperties}>
                        {DIGITS.map((dg, di) => (
                          <b key={di}>{dg}</b>
                        ))}
                      </span>
                    </span>
                  );
                }
                return <i key={ci}>{ch}</i>;
              })}
            </span>
            <small>{stat.label}</small>
          </li>
        );
      })}
    </ul>
  );
}
