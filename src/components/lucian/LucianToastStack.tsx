// Lucian UX/UI Prompt #070 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#070
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import './lucian-070.css';

export type LucianToastKind = 'ok' | 'err' | 'info' | 'wait';

export interface LucianToastPayload {
  kind?: LucianToastKind;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

export interface LucianToastHandle {
  push: (payload: LucianToastPayload) => number;
  resolve: (id: number, next: Omit<LucianToastPayload, 'kind'> & { kind?: LucianToastKind }) => void;
}

interface ToastNode {
  id: number;
  el: HTMLDivElement;
  left: number;
  duration: number;
  kind: LucianToastKind;
  onAction?: () => void;
}

const COLOR_MAP: Record<LucianToastKind, string> = {
  ok: 'var(--ux-mint)',
  err: 'var(--ux-danger)',
  info: 'var(--ux-accent)',
  wait: 'var(--ux-warn)',
};

const ICON_SVG: Record<LucianToastKind, string> = {
  ok: '<svg viewBox="0 0 18 18"><path d="M4 9.4l3.2 3.2L14 5.6"/></svg>',
  err: '<svg viewBox="0 0 18 18"><path d="M9 5v5M9 13h.01"/></svg>',
  info: '<svg viewBox="0 0 18 18"><path d="M9 5.5v4.5M9 12.6h.01M3.5 9a5.5 5.5 0 1 0 11 0 5.5 5.5 0 0 0-11 0z"/></svg>',
  wait: '<i></i>',
};

const DEFAULT_DUR = 4200;

export const LucianToastStack = forwardRef<LucianToastHandle>(function LucianToastStack(_, ref) {
  const rootRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);

  const listRef = useRef<ToastNode[]>([]);
  const openRef = useRef(false);
  const seqRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const layout = () => {
    const zone = zoneRef.current;
    const list = listRef.current;
    const open = openRef.current;
    let acc = 0;

    list.forEach((t, i) => {
      const el = t.el;
      el.classList.toggle('back', !open && i > 0);
      if (open) {
        el.style.setProperty('--y', `${-acc}px`);
        el.style.setProperty('--s', '1');
        el.style.setProperty('--o', '1');
        acc += el.offsetHeight + 8;
      } else {
        el.style.setProperty('--y', `${-(i * 12)}px`);
        el.style.setProperty('--s', (1 - i * 0.055).toFixed(3));
        el.style.setProperty('--o', i > 2 ? '0' : '1');
      }
      el.style.zIndex = String(50 - i);
      el.inert = !open && i > 0;
    });

    if (zone) {
      zone.classList.toggle('has-items', list.length > 0);
      if (list.length === 0) {
        zone.style.height = '0px';
      } else if (open) {
        zone.style.height = `${Math.max(acc, 76)}px`;
      } else {
        zone.style.height = `${68 + Math.min(list.length - 1, 2) * 12}px`;
      }
    }
  };

  const remove = (target: ToastNode, dir?: number) => {
    const list = listRef.current;
    const idx = list.indexOf(target);
    if (idx < 0) return;
    list.splice(idx, 1);
    target.el.classList.add('leave');
    if (dir) {
      target.el.style.setProperty('--dir', String(dir));
      target.el.classList.add('side');
    }
    const timer = window.setTimeout(() => {
      target.el.remove();
    }, 450);
    timersRef.current.push(timer);
    layout();
  };

  const push = (payload: LucianToastPayload): number => {
    const zone = zoneRef.current;
    const live = liveRef.current;
    if (!zone) return -1;

    const kind: LucianToastKind = payload.kind ?? 'info';
    const dur = payload.durationMs ?? DEFAULT_DUR;
    const el = document.createElement('div');
    el.className = 'u070-t enter';
    el.style.setProperty('--c', COLOR_MAP[kind]);
    el.setAttribute('role', kind === 'err' ? 'alert' : 'status');

    el.innerHTML =
      `<span class="u070-ic" aria-hidden="true">${ICON_SVG[kind]}</span>` +
      '<span class="u070-tx"><b></b><small></small></span>' +
      (payload.actionLabel ? '<button class="u070-act" type="button"></button>' : '') +
      '<button class="u070-x" type="button" aria-label="关闭通知"><svg viewBox="0 0 14 14"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg></button>' +
      '<span class="u070-bar" aria-hidden="true"></span>';

    const titleEl = el.querySelector('b');
    const subEl = el.querySelector('small');
    if (titleEl) titleEl.textContent = payload.title;
    if (subEl) {
      subEl.textContent = payload.subtitle ?? '';
      subEl.style.display = payload.subtitle ? 'block' : 'none';
    }
    const actBtn = el.querySelector('.u070-act') as HTMLButtonElement | null;
    if (actBtn && payload.actionLabel) {
      actBtn.textContent = payload.actionLabel;
    }

    const node: ToastNode = {
      id: ++seqRef.current,
      el,
      left: kind === 'wait' ? Infinity : dur,
      duration: dur,
      kind,
      onAction: payload.onAction,
    };

    // Keep stack tidy (max 6 DOM items)
    if (listRef.current.length >= 6) {
      const oldest = listRef.current[listRef.current.length - 1];
      if (oldest) remove(oldest);
    }

    zone.appendChild(el);
    listRef.current.unshift(node);
    void el.offsetWidth;
    el.classList.remove('enter');
    layout();
    if (live) live.textContent = payload.title;

    el.querySelector('.u070-x')?.addEventListener('click', () => remove(node));
    if (actBtn) {
      actBtn.addEventListener('click', () => {
        node.onAction?.();
        remove(node);
      });
    }

    // Swipe-to-dismiss gesture
    let sx = 0;
    let dx = 0;
    let down = false;
    el.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      down = true;
      sx = e.clientX;
      dx = 0;
      el.setPointerCapture(e.pointerId);
      el.classList.add('drag');
    });
    el.addEventListener('pointermove', (e) => {
      if (!down) return;
      dx = e.clientX - sx;
      el.style.setProperty('--dx', `${dx}px`);
      el.style.setProperty('--o', String(Math.max(0.2, 1 - Math.abs(dx) / 240)));
    });
    const end = () => {
      if (!down) return;
      down = false;
      el.classList.remove('drag');
      if (Math.abs(dx) > 84) {
        remove(node, dx > 0 ? 1 : -1);
      } else {
        el.style.setProperty('--dx', '0px');
        layout();
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    return node.id;
  };

  const resolve = (
    id: number,
    next: Omit<LucianToastPayload, 'kind'> & { kind?: LucianToastKind }
  ) => {
    const node = listRef.current.find((t) => t.id === id);
    if (!node) {
      push({ ...next, kind: next.kind ?? 'ok' });
      return;
    }
    const kind = next.kind ?? 'ok';
    node.kind = kind;
    node.el.style.setProperty('--c', COLOR_MAP[kind]);
    node.el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    const ic = node.el.querySelector('.u070-ic');
    if (ic) ic.innerHTML = ICON_SVG[kind];
    const titleEl = node.el.querySelector('b');
    if (titleEl) titleEl.textContent = next.title;
    const subEl = node.el.querySelector('small');
    if (subEl) {
      subEl.textContent = next.subtitle ?? '';
      subEl.style.display = next.subtitle ? 'block' : 'none';
    }
    node.duration = next.durationMs ?? DEFAULT_DUR;
    node.left = node.duration;
    if (liveRef.current) liveRef.current.textContent = next.title;
  };

  useImperativeHandle(ref, () => ({ push, resolve }));

  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return;

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (!openRef.current) {
        const snapshot = listRef.current.slice();
        snapshot.forEach((t, i) => {
          if (i > 0 || t.left === Infinity) return;
          t.left -= dt;
          t.el.style.setProperty('--left', Math.max(0, t.left / t.duration).toFixed(3));
          if (t.left <= 0) remove(t);
        });
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const setOpen = (v: boolean) => {
      if (openRef.current === v) return;
      openRef.current = v;
      layout();
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') setOpen(true);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !zone.contains(document.activeElement)) setOpen(false);
    };
    const onFocusIn = () => setOpen(true);
    const onFocusOut = (e: FocusEvent) => {
      if (!zone.contains(e.relatedTarget as Node | null)) setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('button') && listRef.current.length > 1) {
        setOpen(!openRef.current);
      }
    };

    zone.addEventListener('pointerenter', onEnter);
    zone.addEventListener('pointerleave', onLeave);
    zone.addEventListener('focusin', onFocusIn);
    zone.addEventListener('focusout', onFocusOut);
    zone.addEventListener('click', onClick);

    return () => {
      cancelAnimationFrame(rafId);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      zone.removeEventListener('pointerenter', onEnter);
      zone.removeEventListener('pointerleave', onLeave);
      zone.removeEventListener('focusin', onFocusIn);
      zone.removeEventListener('focusout', onFocusOut);
      zone.removeEventListener('click', onClick);
      listRef.current.forEach((n) => n.el.remove());
      listRef.current = [];
    };
  }, []);

  return (
    <div className="u070-dock" aria-label="系统通知">
      <div ref={rootRef} className="ux u070">
        <div ref={zoneRef} className="u070-zone" role="region" aria-label="通知堆叠" tabIndex={-1}>
          <div ref={liveRef} className="u070-live" aria-live="polite" />
        </div>
      </div>
    </div>
  );
});
