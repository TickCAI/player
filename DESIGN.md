# Meridian Design System

Self-contained design specification extracted and synthesized from the reference tokens in `tokens-for-ai/`. Every token name, class, layout component, and copy string is original and free of proprietary fonts, logos, or legacy selectors.

## 1. Visual Language

- **Theme**: Obsidian cinema dark canvas (`#000000` / `#050505`) paired with calibrated warm champagne gold accents (`#D4AF37`, `#F1D78A`, `#8A6E24`) and high-contrast optical white (`rgba(255,255,255,0.95)`).
- **60-30-10 Color Discipline**:
  - 60% neutral void canvas (`#000000` → `#050505`)
  - 30% structural dark surfaces (`#111111`, `#1A1A1A`, `#1C1C1E`), translucent glass layers, hairline dividers (`rgba(255,255,255,0.06–0.12)`)
  - 10% warm gold focal accents (`#D4AF37` on primary CTAs, progress indicators, active highlights, focus rings)
- **Liquid Glass State Machine**:
  - **Rest**: `rgba(18, 18, 20, 0.42)` + `backdrop-filter: blur(20px) saturate(110%)` + top specular edge `inset 0 1px 0 rgba(255,255,255,0.22)`
  - **Bright Backdrop**: Darkens rest surface to `rgba(0,0,0,0.52)` with `brightness(0.92)` for WCAG AA legibility over high-key frames
  - **Hover / Active Inversion**: Flips to crisp `rgba(255,255,255,0.96)` pill surface with `#1A1A1A` dark ink, `0 6px 16px rgba(0,0,0,0.26)` shadow, and `scale(1.02)`
  - **Sibling Dim**: When hovering an inactive control inside a segmented bar, the currently selected item steps back to `rgba(255,255,255,0.12)` with `inset 0 0 0 1px rgba(255,255,255,0.36)`
  - **Popover / Panel**: `rgba(14, 14, 16, 0.72)` + `backdrop-filter: blur(26px) saturate(165%)` + `inset 0 1px 0 rgba(255,255,255,0.18), 0 18px 44px rgba(0,0,0,0.42)`

## 2. Typography

No proprietary fonts or lazy defaults. Paired via Google Fonts:
- **Display & Navigation**: `Plus Jakarta Sans`, `Noto Sans SC`, system sans
- **Body Prose**: `DM Sans`, `Noto Sans SC`, system sans
- **Metrics / Timecodes**: `JetBrains Mono` with `font-variant-numeric: tabular-nums`

Type scale:
- Hero Display: `clamp(2.25rem, 4.4vw, 3.75rem)`, weight `700`, line-height `1.12`, letter-spacing `-0.025em`, `text-wrap: balance`
- Section Title: `20px–24px`, weight `600`, letter-spacing `-0.015em`
- Card Title: `15px–16px`, weight `600`
- Body: `14px–15px`, weight `400`, line-height `1.6`
- Metadata: `12px–13px`, unboxed text separated by `·`

## 3. Spacing & Geometry

Base unit: **2px / 4px grid** (`2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 40px`).
- Outer horizontal padding: `clamp(24px, 4vw, 56px)`
- Scaling utility unit (`--mdn-unit`): `clamp(0.78px, calc(100vw / 1280), 1px)`
- Nested radius scale: `4px` (xs), `8px` (sm), `12px` (poster/card), `16px` (medium container), `18px` (inner panel), `24px` (dialog/overlay), `26px` (featured sheet), `999px` (interactive button/segmented controls)

## 4. Motion & Physics

- `--mdn-ease-ios`: `cubic-bezier(0.25, 1, 0.5, 1)` — hover transitions & navigation states
- `--mdn-ease-spring`: `cubic-bezier(0.175, 0.885, 0.32, 1.275)` — playful tactile lift
- `--mdn-ease-elastic`: `cubic-bezier(0.34, 1.56, 0.64, 1)` — emphasis pop
- `--mdn-ease-out-expo`: `cubic-bezier(0.16, 1, 0.3, 1)` — panels & routine micro-feedback (`<= 200ms`)
- `--mdn-ease-sheet`: `cubic-bezier(0.32, 0.72, 0, 1)` — modal/drawer entrances
- `--mdn-ease-press`: `cubic-bezier(0.2, 0, 0, 1)` — active press scale (`0.96`)
- Ambient loops: Ken Burns (`40s alternate`), skeleton shimmer (`2.8s`), subtle breathing opacity (`3.2s`). All non-essential motion disabled under `@media (prefers-reduced-motion: reduce)`.

## 5. Layering (z-index)

- `0`: Base canvas & ambient backdrops
- `10`: Raised media shelves
- `50`: Sticky Liquid Glass top bar
- `100`: Popovers & filter menus
- `1000`: Detail drawer & search overlay
- `9000`: Full-screen theater player stage
- `9999`: Toasts & transient confirmations
