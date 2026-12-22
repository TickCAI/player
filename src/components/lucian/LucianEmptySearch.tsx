// Lucian UX/UI Prompt #092 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#092
import type { CSSProperties } from 'react';
import './lucian-092.css';

export interface LucianFilterSuggestion {
  key: string;
  filterLabel: string;
  resultCount: number;
  onRemove: () => void;
}

interface LucianEmptySearchProps {
  title: string;
  subtitle: string;
  suggestions: LucianFilterSuggestion[];
  onResetAll?: () => void;
  resetLabel?: string;
}

export function LucianEmptySearch({
  title,
  subtitle,
  suggestions,
  onResetAll,
  resetLabel = '重置全部筛选',
}: LucianEmptySearchProps) {
  return (
    <div className="ux u092-empty" role="status">
      <div className="u092-art" aria-hidden="true">
        <svg viewBox="0 0 150 92">
          <path className="u092-shelf" d="M8 30h134M8 56h134M8 82h134" />
          <g className="u092-lens">
            <circle cx="34" cy="38" r="20" />
            <path className="gl" d="M24 30a12 12 0 0 1 8-5" />
            <path d="M48 52l14 14" />
          </g>
        </svg>
      </div>

      <p className="u092-nt">{title}</p>
      <p className="u092-ns">{subtitle}</p>

      {(suggestions.length > 0 || onResetAll) && (
        <div className="u092-sgs">
          {suggestions.map((sg, i) => (
            <button
              key={sg.key}
              type="button"
              className="u092-sg"
              style={{ '--i': i } as CSSProperties}
              onClick={sg.onRemove}
            >
              <s>{sg.filterLabel}</s>
              <span>
                移除后可显示 <b>{sg.resultCount}</b> 部作品
              </span>
              <svg viewBox="0 0 15 15" aria-hidden="true">
                <path d="M3 7.5h9M8.5 4l3.5 3.5L8.5 11" />
              </svg>
            </button>
          ))}
          {onResetAll && (
            <button
              type="button"
              className="u092-sg"
              style={{ '--i': suggestions.length } as CSSProperties}
              onClick={onResetAll}
            >
              <span className="text-center font-medium text-white/90">{resetLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
