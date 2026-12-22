# Polaris Player 设计令牌（Design Tokens）

> 来源：`C:\Program Files\WindowsApps\Name.PolarisPlayer_5.3.0.0_x64__tz0syecxs9pb0\Polaris Player.exe` 内嵌 Tauri 前端资产（109 个文件，已 brotli 解压）。
> 分析工具：REA 7.2.0（PE 资源/桌面应用识别）+ 静态 CSS/HTML 扫描。
> 版本：Polaris Player 5.3.0.0（MSIX）。生成时间：2026-12-22。

## 1. 资产清单

| 类别 | 文件 | 说明 |
|---|---|---|
| HTML | `index.html` (498,902 B)、`mpv-overlay.html` (783,809 B)、`danmaku-overlay.html` (66,912 B) | 主界面 / mpv 覆盖层 / 弹幕覆盖层 |
| CSS | `styles/main.css` (1,200,509 B)、`mid.css`、`tail.css`、`tracking.css`、`nav-fangan1.css`、`mpv-hotkeys.css`、`guangya-cloud.css`、`polaris-library-editor.css` | 主样式与模块样式 |
| JS | `js/*.js` 约 52 个模块 + `js/core/01–09` + `dist/solid/polaris-solid.js` | 播放器/海报墙/弹幕/设置等 |
| 字体 | `styles/PolarisNavFZ.ttf` (2.8 MB)、`styles/PolarisCWSC.ttf` (17.8 MB) | 可变字重 400–900 |
| 图片/SVG | `styles/polaris-mark.png`、`styles/icons/guangya.svg` | Logo 与图标 |
| 第三方 | `polaris-vendor/*`（约 38 个模块 + wasm） | 元数据/刮削/库核心 |

## 2. 色彩令牌

### 2.1 品牌与语义色

| Token | 值 | 用途 |
|---|---|---|
| `gold-primary` | `#D4AF37` | 品牌主金（金卡/徽章/强调） |
| `gold-light` | `#F1D78A` | 高光金（渐变亮端） |
| `gold-dark` | `#8A6E24` | 暗金（渐变暗端） |
| `gold-glow` | `rgba(212,175,55,0.5)` | 金色光晕 |
| `gold-alt` | `#DFAE4A` | mpv 覆盖层金色 |
| `accent-play` | `#32D74B` | 播放/成功绿 |
| `blue` | `#0A84FF` | iOS 蓝（链接/选中） |
| `green` | `#32D74B` | 成功绿 |
| `orange` | `#ff9f0a` | 警告橙 |
| `red` | `#ff453a` | 错误红 |
| `ios-blue` | `#0A84FF` | 库浏览器蓝 |
| `ios-green` | `#30D158` | 库浏览器绿 |
| `ios-purple` | `#BF5AF2` | 库浏览器紫 |
| `ios-danger` | `#ff3b30` | 危险红 |
| `ios-success` | `#34c759` | 成功绿 |

### 2.2 深色中性 / 表面

| Token | 值 | 用途 |
|---|---|---|
| `bg-dark` | `#000000` | 应用底色 |
| `v10-bg-base` | `#050505` | V10 底色 |
| `ink-0` | `#050405` | 跟踪模块最暗 |
| `ink-1` | `#0c0a0b` | 跟踪模块暗 1 |
| `ink-2` | `#141213` | 跟踪模块暗 2 |
| `surface-1` | `#111111` | 近黑表面 |
| `surface-2` | `#1a1a1a` | 深灰表面/浅色文本色 |
| `surface-3` | `#1c1c1e` | iOS 深灰（浅色面板文字） |
| `surface-4` | `#1f2937` | 蓝灰（少量使用） |
| `glass-base` | `rgba(20, 20, 20, 0.55)` | 玻璃底 |
| `glass-bg` | `rgba(28, 26, 28, 0.56)` | 跟踪玻璃底 |
| `glass-bg-strong` | `rgba(22, 20, 22, 0.78)` | 强玻璃底 |
| `v10-glass-surface` | `rgba(20, 20, 20, 0.65)` | V10 玻璃面 |
| `mpv-glass` | `rgba(11, 11, 11, .92)` | 播放器玻璃 |

### 2.3 文本色

| Token | 值 | 用途 |
|---|---|---|
| `text-main` | `rgba(255,255,255,0.95)` | 主文本（暗底） |
| `text-sub` | `rgba(255,255,255,0.60)` | 次文本（暗底） |
| `text-mute` | `rgba(235,235,245,0.6)` | 跟踪次文本 |
| `text-faint` | `rgba(235,235,245,0.38)` | 跟踪弱文本 |
| `text-on-light` | `#1c1c1e` | 浅色面板文字 |
| `text-on-light-2` | `rgba(60,60,67,0.6)` | 浅色面板次文本 |
| `text-on-light-3` | `rgba(60,60,67,0.35)` | 浅色面板弱文本 |
| `text-inverse` | `#1a1a1a` | 白色按钮/选中文字 |
| `white` | `#ffffff` | 纯白 |
| `text-f5` | `#f5f5f7` | 跟踪主文本 |

### 2.4 边框与高光

| Token | 值 | 用途 |
|---|---|---|
| `border-hairline` | `rgba(255,255,255,0.06)` | 分隔线 |
| `border-1` | `rgba(255,255,255,0.08)` | 常用边框 |
| `border-2` | `rgba(255,255,255,0.1)` | 常用边框（高） |
| `border-3` | `rgba(255,255,255,0.12)` | 常用边框（更高） |
| `border-4` | `rgba(255,255,255,0.22)` | 高亮边框 |
| `highlight-top` | `rgba(255,255,255,0.15)` | 顶部高光 |
| `hairline-inner` | `rgba(255,255,255,0.045)` | 内发丝线 |

### 2.5 出现频率最高的原始颜色（CSS 全量扫描，前 30）

| 次数 | 颜色 |
|---:|---|
| 589 | `#fff` |
| 190 | `#000` |
| 116 | `#1c1c1e` |
| 104 | `rgba(255,255,255,0.1)` |
| 103 | `#1a1a1a` |
| 95 | `rgba(255,255,255,0.08)` |
| 78 | `rgba(255,255,255,0.5)` |
| 73 | `rgba(255, 255, 255, 0.95)` |
| 72 | `rgba(255,255,255,0.4)` |
| 67 | `#ffffff` |
| 66 | `rgba(255,255,255,0.22)` |
| 66 | `rgba(255,255,255,0.06)` |
| 65 | `rgba(0,0,0,0.5)` |
| 61 | `#111` |
| 60 | `rgba(255, 255, 255, 0.08)` |
| 59 | `rgba(255, 255, 255, 0.12)` |
| 58 | `rgba(255, 255, 255, 0.5)` |
| 56 | `rgba(255, 255, 255, 0.1)` |
| 52 | `rgba(255,255,255,0.35)` |
| 51 | `#1f2937` |
| 51 | `rgba(255, 255, 255, 0.24)` |
| 51 | `rgba(0, 0, 0, 0.06)` |
| 49 | `rgba(0,0,0,0.28)` |
| 49 | `rgba(255, 255, 255, 0.6)` |
| 48 | `rgba(255, 255, 255, 0.96)` |
| 47 | `rgba(255,255,255,0.12)` |
| 46 | `rgba(255,255,255,0.45)` |
| 46 | `rgba(255, 255, 255, 0.2)` |
| 45 | `rgba(255,255,255,0.15)` |
| 45 | `rgba(255, 255, 255, 0.55)` |

## 3. 字体令牌

- 品牌字体：`PolarisNavFZ`（导航/标题，可变字重 400–900，`font-display: block`），`PolarisCWSC`（正文/控件，400–900）。
- 字体栈（导航）：`"PolarisNavFZ", "PolarisCWSC", "PingFang SC", "Microsoft YaHei", "Source Han Sans SC", "Hiragino Sans GB", system-ui, sans-serif`
- 字体栈（正文/控件）：`"PolarisCWSC", -apple-system, "SF Pro Rounded", "SF Pro Display", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`
- 系统栈：`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif`
- 等宽：`ui-monospace, "SF Mono", Menlo, monospace`（另有 JetBrains Mono 用于许可页等）
- 字重使用：600（273 次）> 700（247）> 500（198）> 800（68）> 400（26）> 650（22）。

### 字号阶梯（px，按使用频次）

| 字号 | 次数 | 角色建议 |
|---:|---:|---|
| 6px | 6 | 角标/微标签 |
| 7px | 3 | 角标/微标签 |
| 8px | 7 | 角标/微标签 |
| 8.5px | 2 | 角标/微标签 |
| 8.8px | 1 | 角标/微标签 |
| 9px | 32 | 角标/微标签 |
| 9.5px | 11 | 标签/说明 |
| 10px | 102 | 标签/说明 |
| 10.5px | 22 | 标签/说明 |
| 11px | 204 | 标签/说明 |
| 11.5px | 22 | 小正文 |
| 12px | 265 | 小正文 |
| 12.5px | 29 | 正文（主） |
| 13px | 242 | 正文（主） |
| 13.5px | 12 | 正文/按钮 |
| 14px | 186 | 正文/按钮 |
| 14.5px | 8 | 正文/按钮 |
| 15px | 93 | 正文/按钮 |
| 15.5px | 3 | 小标题 |
| 16px | 63 | 小标题 |
| 17px | 17 | 小标题 |
| 18px | 40 | 小标题 |
| 19px | 5 | 标题 |
| 20px | 14 | 标题 |
| 22px | 14 | 标题 |
| 24px | 14 | 标题 |
| 26px | 2 | 大标题 |
| 28px | 10 | 大标题 |
| 30px | 1 | 大标题 |
| 32px | 10 | 大标题 |
| 34px | 2 | 展示标题 |
| 36px | 2 | 展示标题 |
| 38px | 3 | 展示标题 |
| 40px | 2 | 展示标题 |
| 42px | 3 | 展示标题 |
| 46px | 1 | 展示标题 |
| 48px | 9 | 展示标题 |
| 52px | 1 | 展示标题 |
| 55px | 1 | 展示标题 |
| 56px | 2 | 展示标题 |

### 行高

常用：`1`（92 次，单行控件）> `1.4`（36）> `1.5`（33）> `1.2`（23）> `1.3`（21）> `1.25`（16）> `1.6`（15）。

### 字距

常用：`0.2px`（47）> `0.3px`（39）> `0.5px`（34）> `1.5px`（30）> `1px`（25）> `2px`（22）；负值用于大标题（`-0.2px` 17 次、`-0.5px` 9 次、`-1.5px`/`-2px` 各 4 次）。

## 4. 圆角

| Token | 值 | 用途 |
|---|---|---|
| `radius-poster` | `12px` | 海报/卡片（跟踪模块） |
| `radius-m` | `16px` | 中号容器 |
| `radius-inner` | `18px` | 内部卡片 |
| `radius-l` | `24px` | 大容器/弹层 |
| `radius-card` | `26px` | 跟踪卡片 |
| `radius-full` | `999px` / `50%` | 药丸/圆形 |
| `v2-r` | `12px` | V2 卡片 |

原始频率：`50%`(304) > `12px`(101) > `999px`(100) > `10px`(86) > `14px`(85) > `8px`(71) > `6px`(62) > `4px`(58) > `20px`(50) > `16px`(46)。

## 5. 间距

基础网格为 2px 级，高频值：`8px`(176) > `10px`(124) > `6px`(111) > `12px`(99) > `2px`(53) > `4px`(49) > `16px`(41) > `14px`(36) > `5px`(29) > `20px`(16) > `24px`(10)。

| Token | 值 |
|---|---|
| `space-1` | `2px` |
| `space-2` | `4px` |
| `space-3` | `6px` |
| `space-4` | `8px` |
| `space-5` | `10px` |
| `space-6` | `12px` |
| `space-7` | `14px` |
| `space-8` | `16px` |
| `space-9` | `20px` |
| `space-10` | `24px` |
| `space-11` | `32px` |

## 6. 玻璃拟态（Liquid Glass）

| Token | 值 |
|---|---|
| `glass-blur` | `blur(20px)` |
| `glass-base` | `rgba(20, 20, 20, 0.55)` |
| `glass-border` | `rgba(255, 255, 255, 0.12)` |
| `glass-highlight` | `rgba(255, 255, 255, 0.15)` |
| `pp-filter` | `blur(26px) saturate(110%)` |
| `ph-frost-blur` | `blur(26px) saturate(165%)` |
| `nv-rest-filter` | `blur(20px) saturate(110%)` |
| `cos-glass-base` | `rgba(255, 255, 255, 0.05)` |
| `cos-glass-border` | `rgba(255, 255, 255, 0.1)` |
| `cos-glass-highlight` | `rgba(255, 255, 255, 0.2)` |

统计：`backdrop-filter` 共 294 处，`linear-gradient` 322 处，`radial-gradient` 74 处。

## 7. 阴影

| Token | 值 |
|---|---|
| `elev` | `0 1px 3px rgba(0,0,0,0.32), 0 6px 14px rgba(0,0,0,0.36), 0 12px 24px rgba(0,0,0,0.28)` |
| `popover` | `0 3px 10px rgba(0,0,0,0.22)` |
| `modal` | `0 6px 16px rgba(0,0,0,0.26)` |
| `pp` | `inset 0 1px 0 rgba(255,255,255,0.18), 0 18px 44px rgba(0,0,0,0.34)` |
| `iconGlass` | `0 10px 20px rgba(0,0,0,0.2)` |
| `navInset` | `inset 0 1px 0 rgba(255,255,255,0.22)` |
| `pill` | `0 1px 3px rgba(0,0,0,0.2)` |

## 8. 动效

| Token | 值 | 说明 |
|---|---|---|
| `ease-ios` | `cubic-bezier(0.25, 1, 0.5, 1)` | iOS 风格缓出 |
| `ease-spring` | `cubic-bezier(0.175, 0.885, 0.32, 1.275)` | 弹性 |
| `ease-elastic` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 过冲弹性 |
| `ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | 指数缓出 |
| `v2-ease-sheet` | `cubic-bezier(0.32, 0.72, 0, 1)` | 底部面板 |
| `press` | `cubic-bezier(.2, 0, 0, 1)` | 按压反馈 |
| `bounce` | `cubic-bezier(.175, .885, .32, 1.2)` | 弹跳 |

时长：`0.2s`（最常见，hover/过渡）> `0.25s` > `0.3s` > `0.15s`；入场 `0.26s–0.42s`；骨架屏 `1.5s–2.8s` 循环。

## 9. 图层（z-index）

`0–10` 基础层，`20–60` 悬浮/导航，`100–1000` 面板，`9999–99999` 遮罩/许可层，`2147483647` Toast 顶层。

## 10. 布局常量

| Token | 值 |
|---|---|
| `cb-sidebar-width` | `260px` |
| `favcab-side` | `clamp(20px, 2.4vw, 44px)` |
| `lcb-pad-x` | `clamp(24px, 4vw, 56px)` |
| `pops-card-w` | `clamp(300px, 22.5vw, 432px)` |
| `pw-disc-r` | `clamp(16px, 1.23vw, 24px)` |
| `tbu` | `clamp(0.78px, calc(100vw / 1280), 1px)` |
| `lib-portrait-min-w` | `240px` |

## 11. 复用建议（CSS 变量骨架）

```css
:root {
  /* 色彩 */
  --color-bg: #000;
  --color-surface: #1a1a1a;
  --color-surface-2: #1c1c1e;
  --color-gold: #D4AF37;
  --color-gold-light: #F1D78A;
  --color-gold-dark: #8A6E24;
  --color-text: rgba(255,255,255,0.95);
  --color-text-sub: rgba(255,255,255,0.6);
  --color-border: rgba(255,255,255,0.1);

  /* 玻璃 */
  --glass-bg: rgba(20,20,20,0.55);
  --glass-blur: blur(20px);
  --glass-border: rgba(255,255,255,0.12);

  /* 圆角/间距 */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --space-2: 4px;
  --space-4: 8px;
  --space-6: 12px;
  --space-8: 16px;

  /* 动效 */
  --ease-ios: cubic-bezier(0.25,1,0.5,1);
  --ease-spring: cubic-bezier(0.175,0.885,0.32,1.275);
  --dur-fast: 0.2s;
  --dur-base: 0.3s;
}
```

## 12. 方法说明

1. 用 REA 对 `Polaris Player.exe` 做 PE 资源/桌面应用识别，确认其为 Rust/Tauri 壳，前端资产内嵌于 `.rdata`。
2. 解析 PE 节表，扫描 `.rdata` 中的 `(ptr, len)` 资产表，对数据块做 Brotli 解压，得到 108 个前端文件；`PolarisCWSC.ttf` 因超出扫描窗口，单独从其路径字符串后直接 Brotli 解压得到，共 109 个文件。
3. 通过数据块前的路径字符串还原原始路径（`/styles/*`、`/js/*`、`/polaris-vendor/*`、`/dist/solid/*`、`*.html`），输出到 `E:\前端资产\extracted\assets`。
4. 用脚本统计所有 CSS/HTML 中的自定义属性、颜色、字体、字号、圆角、阴影、模糊、动画与 z-index，汇总为上表。
