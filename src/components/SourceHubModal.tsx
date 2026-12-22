import React, { useEffect, useState } from 'react';
import { CheckCircle2, Pencil, RefreshCw, Trash2, Wifi, X } from 'lucide-react';
import { PROTOCOL_META } from '../data/sources';
import type { MediaSource, SourceProtocol } from '../types/media';
import {
  syncRemoteLibrary,
  testSourceConnection,
  type RemoteLibraryItem,
} from '../utils/serverProbe';
import { SourceLogo } from './SourceLogo';
import { LucianLiquidButton } from './lucian/LucianLiquidButton';

const PROTOCOLS: SourceProtocol[] = [
  'emby',
  'jellyfin',
  'plex',
  'feiniu',
  'cd2',
  'openlist',
  'webdav',
  'guangya',
  'smb',
  'sftp',
];

interface SourceHubModalProps {
  sources: MediaSource[];
  initialProtocol?: SourceProtocol;
  onClose: () => void;
  onSaveSource: (source: MediaSource) => void;
  onDeleteSource: (sourceId: string) => void;
  onNotify: (msg: string) => void;
}

export const SourceHubModal: React.FC<SourceHubModalProps> = ({
  sources,
  initialProtocol = 'emby',
  onClose,
  onSaveSource,
  onDeleteSource,
  onNotify,
}) => {
  const [selectedProtocol, setSelectedProtocol] = useState<SourceProtocol>(initialProtocol);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState(PROTOCOL_META[initialProtocol].defaultUrl);
  const [username, setUsername] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [probeMsg, setProbeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [syncingLib, setSyncingLib] = useState(false);
  const [remoteItems, setRemoteItems] = useState<RemoteLibraryItem[] | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const meta = PROTOCOL_META[selectedProtocol];

  const handleSelectProtocol = (p: SourceProtocol) => {
    setSelectedProtocol(p);
    setEditingId(null);
    setName('');
    setUrl(PROTOCOL_META[p].defaultUrl);
    setUsername('');
    setApiKey('');
    setProbeMsg(null);
  };

  const handleEditExisting = (src: MediaSource) => {
    setEditingId(src.id);
    setSelectedProtocol(src.protocol);
    setName(src.name);
    setUrl(src.url);
    setUsername(src.username ?? '');
    setApiKey(src.apiKey ?? '');
    setProbeMsg(null);
  };

  const handleTest = async (): Promise<boolean> => {
    if (!url.trim()) {
      setProbeMsg({ ok: false, text: '请输入有效的服务器或挂载地址' });
      return false;
    }
    setProbeMsg(null);
    const result = await testSourceConnection(selectedProtocol, url, apiKey);
    setProbeMsg({ ok: result.ok, text: result.message });
    return result.ok;
  };

  const handleSyncLibrary = async () => {
    if (!url.trim() || !apiKey.trim()) {
      setProbeMsg({ ok: false, text: '请先填写公网地址与 API Key / Token 再同步片库' });
      return;
    }
    setSyncingLib(true);
    setRemoteItems(null);
    const result = await syncRemoteLibrary(selectedProtocol, url, apiKey);
    setSyncingLib(false);
    if (result.ok && result.items) {
      setRemoteItems(result.items);
      setProbeMsg({ ok: true, text: `已通过代理读取 ${result.count ?? result.items.length} 条远端条目` });
    } else {
      setProbeMsg({ ok: false, text: result.message ?? '片库同步失败' });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const newSource: MediaSource = {
      id: editingId ?? `src-${selectedProtocol}-${Date.now()}`,
      name: name.trim() || `${meta.label} 节点`,
      protocol: selectedProtocol,
      category: meta.category,
      url: cleanUrl,
      username: username.trim() || undefined,
      apiKey: apiKey.trim() || undefined,
      status: 'online',
      itemCount: editingId
        ? sources.find((s) => s.id === editingId)?.itemCount ?? 120
        : meta.category === 'server'
          ? 240
          : 180,
      lastSync: '刚刚',
      latencyMs: 22,
    };
    onSaveSource(newSource);
    onNotify(editingId ? `已更新「${newSource.name}」` : `已添加「${newSource.name}」`);
    setEditingId(null);
    setName('');
    setApiKey('');
    setProbeMsg({ ok: true, text: '已保存并加入顶部「我的资源」切换器' });
  };

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="媒体源与云盘接入中心"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-glass-panel mdn-sheet-in flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-[var(--mdn-font-display)] text-[20px] font-bold text-white">
              媒体源配置
            </h2>
            <p className="text-[12.5px] text-white/55">
              支持 Emby、Jellyfin、Plex、CloudDrive2、OpenList、WebDAV 等协议
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mdn-no-scrollbar overflow-y-auto p-6">
          {/* App Dock (mirrors original cosLoginOverlay shelf) */}
          <div className="mdn-no-scrollbar flex gap-2.5 overflow-x-auto pb-2">
            {PROTOCOLS.map((p) => {
              const pMeta = PROTOCOL_META[p];
              const active = selectedProtocol === p;
              const count = sources.filter((s) => s.protocol === p).length;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSelectProtocol(p)}
                  className={`flex shrink-0 flex-col items-center gap-2 rounded-[18px] border px-3.5 py-3 transition-all ${
                    active
                      ? 'border-white/55 bg-white/[0.14] shadow-[0_8px_22px_rgba(0,0,0,0.3)]'
                      : 'border-white/[0.08] bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="relative">
                    <SourceLogo protocol={p} size="lg" />
                    {count > 0 && (
                      <span className="mdn-tabular absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#30D158] px-1 text-[10px] font-bold text-black">
                        {count}
                      </span>
                    )}
                  </div>
                  <span className="whitespace-nowrap text-[12px] font-medium text-white/90">
                    {pMeta.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Split Config Card (mirrors cos-login-box) */}
          <div className="mt-5 grid grid-cols-1 overflow-hidden rounded-[24px] border border-white/12 bg-black/30 md:grid-cols-[260px_1fr]">
            {/* Visual Mood Side */}
            <div
              className="flex flex-col items-center justify-center p-7 text-center"
              style={{ background: meta.gradient }}
            >
              <SourceLogo protocol={selectedProtocol} size="lg" className="h-16 w-16" />
              <h3 className="mt-4 font-[var(--mdn-font-display)] text-[22px] font-bold text-white">
                {meta.label}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/75">
                {meta.tagline}
              </p>
              <p className="mt-4 rounded-full bg-black/30 px-3 py-1 text-[11px] text-white/75">
                {meta.category === 'server' ? '媒体服务器协议' : '云盘 / 存储挂载协议'}
              </p>
            </div>

            {/* Form Side */}
            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-[12.5px] text-white/70">
                  显示名称
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={`例如：家庭 ${meta.label}`}
                    className="mt-1.5 h-10 w-full rounded-[12px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                  />
                </label>

                <label className="block text-[12.5px] text-white/70">
                  用户名（可选）
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className="mt-1.5 h-10 w-full rounded-[12px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block text-[12.5px] text-white/70">
                服务器 / 挂载地址
                <input
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={meta.defaultUrl}
                  className="mdn-tabular mt-1.5 h-10 w-full rounded-[12px] border border-white/12 bg-white/[0.06] px-3.5 text-[13px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                />
              </label>

              <label className="block text-[12.5px] text-white/70">
                {selectedProtocol === 'plex' ? 'X-Plex-Token（可选）' : 'API Key / 访问密码（可选）'}
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="仅保存在本地浏览器，不会上传第三方"
                  className="mt-1.5 h-10 w-full rounded-[12px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                />
              </label>

              {probeMsg && (
                <div
                  className={`flex items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12.5px] ${
                    probeMsg.ok
                      ? 'bg-emerald-500/15 text-emerald-200'
                      : 'bg-rose-500/15 text-rose-200'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{probeMsg.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <LucianLiquidButton
                  width={136}
                  height={40}
                  label={
                    <>
                      <Wifi className="h-4 w-4" />
                      <span>测试连接</span>
                    </>
                  }
                  loadingLabel="探测节点中"
                  doneLabel="连接正常"
                  onAction={handleTest}
                />
                {(selectedProtocol === 'emby' ||
                  selectedProtocol === 'jellyfin' ||
                  selectedProtocol === 'plex') && (
                  <button
                    type="button"
                    disabled={syncingLib}
                    onClick={() => void handleSyncLibrary()}
                    className="mdn-glass-btn inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingLib ? 'animate-spin' : ''}`} />
                    <span>{syncingLib ? '同步中' : '拉取片库'}</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex h-10 items-center rounded-full bg-white/95 px-6 text-[13.5px] font-semibold text-[#111] transition-transform hover:scale-[1.02]"
                >
                  {editingId ? '保存修改' : '保存'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => handleSelectProtocol(selectedProtocol)}
                    className="text-[12.5px] text-white/55 hover:text-white"
                  >
                    取消编辑
                  </button>
                )}
              </div>

              {remoteItems && remoteItems.length > 0 && (
                <div className="rounded-[14px] border border-white/10 bg-white/[0.04] p-3">
                  <p className="mb-2 text-[11.5px] font-medium text-white/55">
                    远端片库预览（前 {remoteItems.length} 项）
                  </p>
                  <div className="mdn-no-scrollbar flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                    {remoteItems.map((it) => (
                      <span
                        key={it.id || it.title}
                        className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[11.5px] text-white/85"
                      >
                        {it.title}
                        {it.year ? ` (${it.year})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Connected Sources List */}
          <div className="mt-7">
            <h3 className="text-[14px] font-semibold text-white/90">
              已配置资源 ({sources.length})
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.04] p-3"
                >
                  <SourceLogo protocol={src.protocol} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-white">{src.name}</p>
                    <p className="mdn-tabular truncate text-[11.5px] text-white/48">
                      {PROTOCOL_META[src.protocol].label} · {src.itemCount} 项
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleEditExisting(src)}
                      aria-label={`编辑 ${src.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white/55 hover:bg-white/12 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {sources.length > 1 &&
                      (pendingDeleteId === src.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSource(src.id);
                              setPendingDeleteId(null);
                              onNotify(`已移除「${src.name}」`);
                            }}
                            className="rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-400"
                          >
                            确认
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="rounded-full bg-white/10 px-2 py-1 text-[11px] text-white/70 hover:bg-white/20"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(src.id)}
                          aria-label={`删除 ${src.name}`}
                          title="删除节点"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-white/55 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
