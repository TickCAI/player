// Lucian UX/UI Prompt #074 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#074
import { useEffect, useRef, useState } from 'react';
import type { NotificationItem } from '../../types/media';
import './lucian-074.css';

interface LucianBellMenuProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenMedia: (mediaId: string) => void;
}

export function LucianBellMenu({
  open,
  onToggle,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onOpenMedia,
}: LucianBellMenuProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [ringing, setRinging] = useState(false);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const prevUnreadRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleList = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  useEffect(() => {
    const prev = prevUnreadRef.current;
    prevUnreadRef.current = unreadCount;
    if (unreadCount > prev) {
      setRinging(false);
      const t = window.setTimeout(() => setRinging(true), 20);
      timersRef.current.push(t);
      const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!rm && badgeRef.current?.animate) {
        badgeRef.current.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }],
          { duration: 420, easing: 'cubic-bezier(.34,1.5,.64,1)' }
        );
      }
    }
  }, [unreadCount]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const handleMarkAll = () => {
    const unreadItems = notifications.filter((n) => !n.read);
    if (unreadItems.length === 0) return;
    unreadItems.forEach((item, i) => {
      const t = window.setTimeout(() => {
        onMarkRead(item.id);
      }, i * 100);
      timersRef.current.push(t);
    });
    const doneT = window.setTimeout(() => onMarkAllRead(), unreadItems.length * 100 + 40);
    timersRef.current.push(doneT);
  };

  return (
    <div className="ux u074-wrap">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`通知中心，${unreadCount} 条未读`}
        title="通知中心"
        className={`u074-bell${ringing ? ' ring' : ''}`}
        onAnimationEnd={() => setRinging(false)}
      >
        <svg viewBox="0 0 22 22" aria-hidden="true">
          <path d="M5.5 15V10a5.5 5.5 0 0 1 11 0v5l1.5 1.5h-14zM9 18.5a2 2 0 0 0 4 0" />
        </svg>
        <span
          ref={badgeRef}
          className={`u074-badge${unreadCount === 0 ? ' zero' : ''}`}
          aria-hidden="true"
        >
          {unreadCount}
        </span>
      </button>

      <div
        role="region"
        aria-label="通知列表"
        className={`u074-pan${open ? '' : ' is-closed'}`}
      >
        <div className="u074-ph" role="tablist" aria-label="通知分类">
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className="u074-tab"
            onClick={() => setFilter('all')}
          >
            全部
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'unread'}
            className="u074-tab"
            onClick={() => setFilter('unread')}
          >
            未读 ({unreadCount})
          </button>
          <button
            type="button"
            className="u074-all"
            disabled={unreadCount === 0}
            onClick={handleMarkAll}
          >
            全部已读
          </button>
        </div>

        <ul className="u074-list mdn-no-scrollbar" aria-live="polite">
          {visibleList.length === 0 ? (
            <li className="py-8 text-center text-[12.5px] text-white/45">
              {filter === 'unread' ? '全部通知已读' : '暂无通知'}
            </li>
          ) : (
            visibleList.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`u074-row${n.read ? ' read' : ''}`}
                  onClick={() => {
                    onMarkRead(n.id);
                    if (n.mediaId) {
                      onOpenMedia(n.mediaId);
                      onClose();
                    }
                  }}
                >
                  <span className="u074-av" aria-hidden="true">
                    {n.title.slice(0, 1)}
                  </span>
                  <span className="u074-tx">
                    <b>{n.title}</b>
                    <span>{n.message}</span>
                    <small>{n.time}</small>
                  </span>
                  <span className="u074-dot" aria-hidden="true" />
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
