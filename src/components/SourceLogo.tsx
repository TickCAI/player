import React from 'react';
import { Cloud, FolderOpen, HardDrive, Network, Play, Server, Shield } from 'lucide-react';
import { PROTOCOL_META } from '../data/sources';
import type { SourceProtocol } from '../types/media';

interface SourceLogoProps {
  protocol: SourceProtocol;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-6 w-6 rounded-full',
  md: 'h-9 w-9 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
};

const ICON_MAP = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4.5 w-4.5',
  lg: 'h-6 w-6',
};

export const SourceLogo: React.FC<SourceLogoProps> = ({ protocol, size = 'md', className = '' }) => {
  const meta = PROTOCOL_META[protocol];
  const iconCls = ICON_MAP[size];

  const renderGlyph = () => {
    switch (protocol) {
      case 'emby':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="currentColor" aria-hidden="true">
            <path d="M12 2 22 12 12 22 2 12 12 2Zm-2 6.6v6.8L15.8 12 10 8.6Z" />
          </svg>
        );
      case 'jellyfin':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="currentColor" aria-hidden="true">
            <path d="M12 2.4c-3.1 0-9.6 11.7-8.1 14.8 1.5 3.1 14.7 3.1 16.2 0C21.6 14.1 15.1 2.4 12 2.4Zm0 6.5c1.5 0 4.5 5.4 3.8 6.8-.7 1.4-6.9 1.4-7.6 0-.7-1.4 2.3-6.8 3.8-6.8Z" />
          </svg>
        );
      case 'plex':
        return (
          <svg viewBox="0 0 24 24" className={iconCls} fill="currentColor" aria-hidden="true">
            <path d="M7.5 3h4.2l5.8 9-5.8 9H7.5l5.8-9L7.5 3Z" />
          </svg>
        );
      case 'feiniu':
        return <Play className={`${iconCls} fill-current`} aria-hidden="true" />;
      case 'cd2':
        return <Cloud className={iconCls} aria-hidden="true" />;
      case 'openlist':
        return <FolderOpen className={iconCls} aria-hidden="true" />;
      case 'webdav':
        return <Server className={iconCls} aria-hidden="true" />;
      case 'guangya':
        return <Cloud className={`${iconCls} fill-current`} aria-hidden="true" />;
      case 'smb':
        return <HardDrive className={iconCls} aria-hidden="true" />;
      case 'sftp':
        return <Shield className={iconCls} aria-hidden="true" />;
      default:
        return <Network className={iconCls} aria-hidden="true" />;
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] ${SIZE_MAP[size]} ${className}`}
      style={{
        background: meta.gradient,
        color: meta.color,
      }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
};
