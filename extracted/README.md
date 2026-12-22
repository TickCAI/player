# extracted/ — Polaris Player 逆向前端资产

REA 7.2.0 从 `Polaris Player.exe`（Windows 商店应用，5.3.0.0）内嵌 Tauri 资产中提取（109 个文件 Brotli 解压）。

## 结构

| 路径 | 内容 | 体积 |
|---|---|---|
| `assets/index.html` | 主界面，924 个唯一 id | 499 KB |
| `assets/mpv-overlay.html` | 播放器覆盖层 | 784 KB |
| `assets/danmaku-overlay.html` | 弹幕层 | 67 KB |
| `assets/styles/main.css` | 主样式表，39,448 行，163 个 @keyframes、44 个 @media | 1.2 MB |
| `assets/styles/nav-fangan1.css` | 导航 Liquid Glass 状态机 | 20 KB |
| `assets/styles/*.ttf` | 私有字体 PolarisCWSC / PolarisNavFZ | 19.6 MB |
| `assets/js/` | 57 个模块（core 9 个、lib、cloud、AI 等） | 9.83 MB |
| `assets/polaris-vendor/` | 36 个第三方文件 | 1.05 MB |
| `DESIGN_TOKENS.md` | REA 令牌总报告（317 行） | 12 KB |
| `tokens.css` / `design-tokens.json` | 令牌变量与结构化数据 | 33 KB |
| `asset_map.json` / `manifest.json` | 资产映射与清单 | 30 KB |
| `token-scan*.json` | 原始扫描结果 | 127 KB |

## 未上传的内容

REA 根目录另有 108 个 hex 命名文件（如 `193cbed_723552_44807f2006c9.js`），它们是 `assets/` 下语义命名文件的原始副本，内容重复，故未上传以节省体积。

## 用途

- 提取设计令牌 → 用 `../tokens-for-ai/` 精选包（81KB）
- 学习交互/信息架构 → 看 `assets/js/core/09-poster-wall.js`、`apple-tv-poster-home.js`、`liquid-glass.js`、`mpv-controller-ui.js`
- 本地重构 → 参考 `../CODE_REVIEW.md` 的 P0→P1→P2

## 版权

商业应用内嵌资源，**仅供个人学习/重构参考**，请勿商用或公开分发。