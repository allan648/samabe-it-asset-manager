---
name: Samabe IT Asset
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#45464d'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#006a61'
  on-secondary: '#ffffff'
  secondary-container: '#86f2e4'
  on-secondary-container: '#006f66'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#271901'
  on-tertiary-container: '#98805d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#89f5e7'
  secondary-fixed-dim: '#6bd8cb'
  on-secondary-fixed: '#00201d'
  on-secondary-fixed-variant: '#005049'
  tertiary-fixed: '#fcdeb5'
  tertiary-fixed-dim: '#dec29a'
  on-tertiary-fixed: '#271901'
  on-tertiary-fixed-variant: '#574425'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
  body-lg:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system powers **Samabe IT Asset**, an enterprise hospitality technology platform built for field technicians at Samabe Bali Suites & Villas. It balances the resort's luxury hospitality identity with technical precision, delivering a crisp, structured, zero-clutter interface optimized for rapid scanning and one-handed mobile operation in bright outdoor or dim back-of-house environments.

### Design Style
- **Corporate / Modern with Minimalist Restraint:** Prioritizes high legibility, strict grid alignment, and generous breathing room.
- **Tactile & Scannable:** Uses pure white elevated surfaces over a soft off-white canvas, anchored by 1px structural borders and clear semantic status indicators.
- **Emotional Response:** Calm, authoritative, and dependable—instilling confidence in technicians managing critical resort infrastructure.

## Colors

The palette pairs Deep Navy Slate authority with Hospitality Teal for primary interactive actions, set against a clean, glare-reducing off-white canvas.

### Core Surfaces & Actions
- **Primary (`#0F172A` - Deep Navy Slate):** Used for primary headings, active navigation states, and high-emphasis text.
- **Secondary (`#0D9488` - Hospitality Teal):** Reserved for primary action buttons, floating action buttons (FAB), active tabs, and key interactive highlights.
- **Canvas Background (`#F8FAFC` - Soft Off-White):** The default application background, reducing eye strain compared to pure white.
- **Elevated Surface (`#FFFFFF` - Pure White):** Used for cards, sticky headers, bottom navigation bars, and modal sheets.
- **Structural Border (`#E2E8F0`):** 1px hairline borders separating cards, list items, and input fields.

### Semantic Status Palette
Status indicators use a high-contrast foreground paired with a soft tinted background:
- **Normal / LYNK Synced:** Text `#10B981` (Emerald Green) on `#ECFDF5` background.
- **Dalam Perbaikan / Stok Menipis:** Text `#F59E0B` (Amber Gold) on `#FFFBEB` background.
- **Rusak Total / Lapor Owner:** Text `#EF4444` (Crimson Red) on `#FEF2F2` background.

## Typography

The typography system pairs **Plus Jakarta Sans** for welcoming, geometric headlines with **Manrope** for crisp, highly legible UI copy and labels.

### Technical & Tabular Data
For device Serial Numbers, MAC addresses, IP addresses, and villa/room numbers, use **JetBrains Mono** (or `Roboto Mono` as fallback) with `font-variant-numeric: tabular-nums` enabled. This ensures vertical alignment in dense asset lists and prevents character ambiguity (e.g., `0` vs `O`, `1` vs `l`).

## Layout & Spacing

The layout is **mobile-first**, engineered around a **390px** viewport width with a 4-column fluid grid, `12px` (`0.75rem`) gutters, and `16px` (`1rem`) outer canvas margins.

### Mobile-First Structure
- **Sticky Top Header:** Fixed `56px` height with `#FFFFFF` background and a `1px` bottom border (`#E2E8F0`).
- **Scrollable Content Area:** Uses `16px` horizontal padding and `12px` vertical gaps between asset cards.
- **4-Tab Bottom Navigation:** Fixed `64px` height (plus safe-area bottom inset) with `#FFFFFF` background and `1px` top border (`#E2E8F0`).
- **Floating Action Button (FAB):** Positioned `16px` above the bottom navigation bar and `16px` from the right edge.

### Responsive Adaptation
- **Tablet (`>= 768px`):** Expands to an 8-column grid with `24px` margins; asset cards reflow into a 2-column layout.
- **Desktop (`>= 1024px`):** Expands to a 12-column grid with `32px` margins and a max-width container of `1280px`; bottom navigation transitions to a persistent left sidebar.

## Elevation & Depth

Hierarchy is established primarily through **tonal contrast** and **low-contrast structural outlines** rather than heavy drop shadows, maintaining a crisp, flat-modern aesthetic.

- **Base Canvas:** `#F8FAFC`
- **Elevated Cards & Sheets:** `#FFFFFF` surface paired with a `1px solid #E2E8F0` border.
- **Floating Elements (FAB, Sticky Header, Bottom Nav):** Use subtle, diffused ambient shadows (`0 4px 12px rgba(15, 23, 42, 0.08)`) tinted with Deep Navy Slate (`#0F172A`) to separate them from scrolling content without visual clutter.

## Shapes

The design system uses a **Rounded (`2`)** shape language, softening technical interfaces to feel approachable and refined while preserving structural precision.

- **Standard UI Elements (Buttons, Inputs, Small Cards):** `0.5rem` (`8px`) border radius.
- **Large Containers (Asset Cards, Modal Sheets):** `1rem` (`16px`) border radius.
- **Status Badges & Chips:** Full pill-shaped (`9999px`) or `0.5rem` (`8px`) depending on density, ensuring clear visual separation from rectangular data fields.

## Components

### Buttons
- **Primary Action:** `#0D9488` (Hospitality Teal) background, `#FFFFFF` text, `0.5rem` radius, `44px` minimum touch target height.
- **Secondary Action:** `#FFFFFF` background, `1px solid #E2E8F0` border, `#0F172A` text.
- **Floating Action Button (FAB):** `56px × 56px` circle, `#0D9488` background, `#FFFFFF` icon, ambient navy shadow.

### Status Chips & Badges
- Compact pill-shaped badges (`24px` height, `8px` horizontal padding) using `label-sm` typography.
- Always pair semantic text color with its corresponding soft tint background (`#ECFDF5` / `#10B981`, `#FFFBEB` / `#F59E0B`, `#FEF2F2` / `#EF4444`).

### Asset Cards
- `#FFFFFF` background, `1px solid #E2E8F0` border, `1rem` (`16px`) radius, `16px` (`space-md`) internal padding.
- Top row: Asset Name (`title-md`) + Status Badge.
- Middle row: Room/Villa number and Serial Number in tabular monospace (`JetBrains Mono`).
- Bottom row: Last synced timestamp or assigned technician (`body-sm`, `#64748B`).

### Lists & Dividers
- List items maintain a minimum `48px` height with `16px` horizontal padding and `1px solid #E2E8F0` bottom dividers.

### Input Fields
- `#FFFFFF` background, `1px solid #E2E8F0` border, `0.5rem` radius, `44px` height.
- Focus state transitions border to `#0D9488` with a subtle `2px` `#0D9488` ring at `20%` opacity.

### Checkboxes & Radio Buttons
- `20px × 20px` touch-friendly controls with `1.5px solid #CBD5E1` unchecked border.
- Checked state fills with `#0D9488` and a crisp `#FFFFFF` checkmark or dot.

### 4-Tab Bottom Navigation Bar
- Fixed `64px` height, `#FFFFFF` background, `1px solid #E2E8F0` top border.
- Active tab uses `#0D9488` for both icon and `label-sm` text; inactive tabs use `#64748B`.