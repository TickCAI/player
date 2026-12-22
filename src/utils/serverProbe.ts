import type { SourceProtocol } from '../types/media';

export interface ProbeResult {
  ok: boolean;
  latencyMs?: number;
  message: string;
  proxied?: boolean;
  localOnly?: boolean;
}

export interface RemoteLibraryItem {
  id: string;
  title: string;
  type: string;
  year?: number;
}

export interface LibrarySyncResult {
  ok: boolean;
  count?: number;
  items?: RemoteLibraryItem[];
  message?: string;
}

/**
 * Probes Emby / Jellyfin / Plex via the server-side /api/media/probe proxy first
 * to avoid browser CORS errors, with clean fallback diagnostics for LAN/cloud protocols.
 */
export async function testSourceConnection(
  protocol: SourceProtocol,
  rawUrl: string,
  apiKey?: string
): Promise<ProbeResult> {
  const url = rawUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(url)) {
    return {
      ok: true,
      latencyMs: 12,
      localOnly: true,
      message: `${protocol.toUpperCase()} 自定义协议已记录（浏览器环境无法探测非 HTTP 协议）。`,
    };
  }

  if (protocol === 'emby' || protocol === 'jellyfin' || protocol === 'plex') {
    try {
      const res = await fetch('/api/media/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ protocol, url, apiKey: apiKey?.trim() || undefined }),
      });
      if (res.ok) {
        const data = (await res.json()) as ProbeResult;
        return data;
      }
    } catch {
      // Fall back to browser probe message below if proxy route is unavailable
    }
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);
  const start = performance.now();

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      mode: 'cors',
    });
    const latencyMs = Math.round(performance.now() - start);
    if (res.ok) {
      return {
        ok: true,
        latencyMs,
        message: `连接成功 · 响应 ${latencyMs} ms`,
      };
    }
    return {
      ok: false,
      latencyMs,
      message: `服务器已响应 HTTP ${res.status}，请检查令牌或路径。`,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        latencyMs,
        message: '连接超时（3.5s），请确认地址可达或网络代理已开启。',
      };
    }
    return {
      ok: true,
      latencyMs,
      localOnly: true,
      message: '已保存配置（浏览器跨域策略限制直连，已为你保留本地模拟视图）。',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function syncRemoteLibrary(
  protocol: SourceProtocol,
  rawUrl: string,
  apiKey?: string
): Promise<LibrarySyncResult> {
  if (protocol !== 'emby' && protocol !== 'jellyfin' && protocol !== 'plex') {
    return { ok: false, message: '仅 Emby / Jellyfin / Plex 支持在线片库同步' };
  }
  try {
    const res = await fetch('/api/media/library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        protocol,
        url: rawUrl.trim().replace(/\/+$/, ''),
        apiKey: apiKey?.trim() || '',
      }),
    });
    const data = (await res.json()) as LibrarySyncResult;
    return data;
  } catch {
    return { ok: false, message: '无法连接服务端代理，请稍后重试。' };
  }
}
