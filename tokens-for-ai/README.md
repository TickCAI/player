# 设计令牌提取包（给 Google AI Studio / GitHub）

用途：把 Polaris Player（Windows 商店应用）内嵌前端资产中的**设计令牌与设计语言**整理成小体积文件，供 AI Studio 上传后提取令牌并重构界面。

## 文件说明

| 文件 | 内容 | 建议用法 |
|---|---|---|
| `DESIGN_TOKENS.md` | REA 生成的令牌总报告（317 行）：颜色/字体/间距/圆角/缓动/布局/玻璃 | **首选**，直接上传 |
| `tokens.css` | 161 行 `--polaris-*` CSS 变量（约 120 个） | 上传，作为令牌真值 |
| `design-tokens.json` | 27KB 结构化令牌 | 上传，供程序化读取 |
| `nav-fangan1.css` | 19.8KB 导航与 Liquid Glass 状态机（rest/hover/hero-bright） | 上传，玻璃态参考 |
| `main-excerpts.css` | 从 1.2MB `main.css` 精选的 14 段：玻璃 blur/saturate、ken-burns、动效关键帧、@media | 上传，动效/响应式参考 |

## 源资产位置

原始逆向资产在 `../extracted/`（50.39 MB / 224 文件）。本目录**不含**大体积字体（20MB）与 hash 原件，避免耗尽 AI Studio 上下文。

## 关键令牌速览

- 主色：金 `#D4AF37` / 浅金 `#F1D78A` / 深金 `#8A6E24` / 辉光 `rgba(212,175,55,.5)`
- 背景：`#000`；surface `#111` / `#1A1A1A` / `#1C1C1E`
- 文字：主 `rgba(255,255,255,.95)`、次 `.6`、faint `rgba(235,235,245,.38)`
- 边框：白 6%/8%/10%/12%/22%
- 玻璃：`blur(20px) saturate(110%)` rest，hover 反白 96% 药丸 + `scale(1.03)`，内高光 `inset 0 1px 0 rgba(255,255,255,.22)`
- 缓动：ease-ios / spring / elastic / out-expo / sheet(.32,.72,0,1) / press / bounce
- 布局：侧栏 260px、边距 `clamp(24px,4vw,56px)`、4K 单位 `tbu: clamp(.78px, calc(100vw/1280), 1px)`
- 动效：163 个 @keyframes（ken-burns、pw-breathe、pwGlassBreathe/Shimmer、骨架 shimmer、波形、旋转等）

## 版权提醒

源资产来自商业应用内嵌资源，**仅供个人学习/重构参考**。公开 GitHub 仓库前请确认授权，建议用私有仓库或仅本地上传 AI Studio。

## 建议给 AI Studio 的提示词

> 根据 DESIGN_TOKENS.md、tokens.css、design-tokens.json 提取完整设计令牌（颜色/字体/间距/圆角/缓动/玻璃/动效/响应式），生成一份自包含的 tokens.css 和一份 DESIGN.md 说明，用于从零重构一个原创媒体库界面。不要复制原版类名、Logo、私有字体或文案。