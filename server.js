import express from 'express';
import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const STATIC_DIR = path.join(__dirname, 'dist');
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_PROTOCOLS = new Set(['emby', 'jellyfin', 'plex']);
const MAX_RESPONSE_BYTES = 512 * 1024;
const REQUEST_TIMEOUT_MS = 4000;

app.use(express.json({ limit: '16kb' }));

function isPrivateOrReservedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80') || lower.startsWith('ff')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function validatePublicTarget(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length > 512) {
    return { ok: false, reason: 'invalid', message: '请输入有效的服务器地址' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'invalid', message: '地址格式不正确' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'invalid', message: '仅支持 http 或 https 协议地址' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'invalid', message: '地址中请勿直接包含账号密码' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === 'metadata.google.internal' ||
    host === 'metadata'
  ) {
    return {
      ok: false,
      reason: 'private',
      message: '检测到内网或本机地址：云端代理仅支持探测公网 HTTPS/HTTP 服务，已为你保存在本地。',
    };
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      return {
        ok: false,
        reason: 'private',
        message: '检测到局域网 IP：云端代理无法直连内网，已为你保存在本地。',
      };
    }
    return { ok: true, origin: parsed.origin };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
      return {
        ok: false,
        reason: 'private',
        message: '目标域名解析至内网或保留地址，已跳过代理探测。',
      };
    }
  } catch {
    return { ok: false, reason: 'dns', message: '无法解析目标域名，请检查地址拼写。' };
  }

  return { ok: true, origin: parsed.origin };
}

async function readBoundedText(response) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const text = await response.text();
    return text.slice(0, MAX_RESPONSE_BYTES);
  }
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new Error('RESPONSE_TOO_LARGE');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

function buildAuthHeaders(protocol, apiKey) {
  const headers = { Accept: 'application/json' };
  if (typeof apiKey === 'string' && apiKey.trim() && apiKey.length <= 256) {
    if (protocol === 'plex') {
      headers['X-Plex-Token'] = apiKey.trim();
    } else {
      headers['X-Emby-Token'] = apiKey.trim();
    }
  }
  return headers;
}

app.post('/api/media/probe', async (req, res) => {
  const { protocol, url, apiKey } = req.body ?? {};
  if (typeof protocol !== 'string' || !ALLOWED_PROTOCOLS.has(protocol)) {
    return res.status(400).json({ ok: false, message: '暂不支持该协议的代理探测' });
  }

  const target = await validatePublicTarget(url);
  if (!target.ok) {
    if (target.reason === 'private') {
      return res.json({ ok: true, localOnly: true, message: target.message });
    }
    return res.status(400).json({ ok: false, message: target.message });
  }

  const endpoint =
    protocol === 'plex'
      ? `${target.origin}/identity`
      : `${target.origin}/System/Info/Public`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const start = Date.now();

  try {
    const upstream = await fetch(endpoint, {
      method: 'GET',
      headers: buildAuthHeaders(protocol, apiKey),
      redirect: 'manual',
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (upstream.status >= 300 && upstream.status < 400) {
      return res.json({
        ok: false,
        latencyMs,
        message: '服务器返回重定向响应，请填写最终直连地址。',
      });
    }

    if (!upstream.ok) {
      return res.json({
        ok: false,
        latencyMs,
        message: `服务器已响应 HTTP ${upstream.status}，请检查令牌或地址。`,
      });
    }

    const bodyText = await readBoundedText(upstream);
    let serverName = protocol.toUpperCase();
    let version = '';
    if (protocol !== 'plex') {
      try {
        const info = JSON.parse(bodyText);
        if (typeof info?.ServerName === 'string') serverName = info.ServerName.slice(0, 48);
        if (typeof info?.Version === 'string') version = info.Version.slice(0, 24);
      } catch {
        // Ignore JSON parse errors for non-JSON responses
      }
    }

    return res.json({
      ok: true,
      proxied: true,
      latencyMs,
      serverName,
      version,
      message: version
        ? `代理连接成功 · ${serverName} v${version} (${latencyMs} ms)`
        : `代理连接成功 · ${serverName} (${latencyMs} ms)`,
    });
  } catch (err) {
    const latencyMs = Date.now() - start;
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return res.json({
      ok: false,
      latencyMs,
      message: isTimeout
        ? '代理连接超时（4s），请确认服务可公网访问。'
        : '无法连接目标服务器，请检查端口或证书状态。',
    });
  } finally {
    clearTimeout(timeout);
  }
});

app.post('/api/media/library', async (req, res) => {
  const { protocol, url, apiKey } = req.body ?? {};
  if (typeof protocol !== 'string' || !ALLOWED_PROTOCOLS.has(protocol)) {
    return res.status(400).json({ ok: false, message: '暂不支持该协议的片库同步' });
  }
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    return res.status(400).json({ ok: false, message: '同步片库需要提供 API Key 或 Token' });
  }

  const target = await validatePublicTarget(url);
  if (!target.ok) {
    return res.status(target.reason === 'private' ? 200 : 400).json({
      ok: false,
      localOnly: target.reason === 'private',
      message: target.message,
    });
  }

  const endpoint =
    protocol === 'plex'
      ? `${target.origin}/library/sections`
      : `${target.origin}/Items?Recursive=true&IncludeItemTypes=Movie,Series&Limit=24`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const upstream = await fetch(endpoint, {
      method: 'GET',
      headers: buildAuthHeaders(protocol, apiKey),
      redirect: 'manual',
      signal: controller.signal,
    });
    if (!upstream.ok) {
      return res.json({
        ok: false,
        message: `片库接口返回 HTTP ${upstream.status}，请确认访问令牌权限。`,
      });
    }

    const raw = await readBoundedText(upstream);
    const data = JSON.parse(raw);
    const items = [];

    if (protocol === 'plex') {
      const dirs = data?.MediaContainer?.Directory;
      if (Array.isArray(dirs)) {
        for (const d of dirs.slice(0, 24)) {
          items.push({
            id: String(d?.key ?? ''),
            title: typeof d?.title === 'string' ? d.title.slice(0, 80) : '未命名媒体库',
            type: typeof d?.type === 'string' ? d.type.slice(0, 24) : 'library',
          });
        }
      }
    } else if (Array.isArray(data?.Items)) {
      for (const it of data.Items.slice(0, 24)) {
        items.push({
          id: String(it?.Id ?? ''),
          title: typeof it?.Name === 'string' ? it.Name.slice(0, 80) : '未命名影片',
          type: typeof it?.Type === 'string' ? it.Type.slice(0, 24) : 'Movie',
          year: typeof it?.ProductionYear === 'number' ? it.ProductionYear : undefined,
        });
      }
    }

    return res.json({ ok: true, count: items.length, items });
  } catch {
    return res.json({ ok: false, message: '同步片库失败，请检查地址与令牌格式。' });
  } finally {
    clearTimeout(timeout);
  }
});

if (!isProd) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(
    express.static(STATIC_DIR, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm');
        } else if (filePath.endsWith('.ttf')) {
          res.setHeader('Content-Type', 'font/ttf');
        }
      },
    })
  );

  app.use((req, res, next) => {
    if (req.method === 'GET' && !path.extname(req.path)) {
      return res.sendFile(path.join(STATIC_DIR, 'index.html'));
    }
    return next();
  });
}

app.use((err, _req, res, _next) => {
  console.error('[server] Error:', err?.message ?? 'unknown');
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, HOST, () => {
  console.log(`Meridian server running at http://${HOST}:${PORT} (${isProd ? 'prod' : 'dev'})`);
});
