# Phase 1 Implementation Notes — Mobile-First Design System

**Date:** 2026-02-15
**Status:** ✅ Complete

## What Was Changed

### 1. Dependencies Added (`package.json`)
- `clsx` — conditional class composition
- `tailwind-merge` — intelligent Tailwind class merging
- `tailwindcss-safe-area` — safe-area-inset utilities for notch/home-indicator

### 2. Global CSS Enhancements (`app/globals.css`)
- Added `--app-height: 100vh` with `@supports (height: 100dvh)` override to `100dvh`
- Added `html, body` block with:
  - `height: var(--app-height)` + `min-height: 100vh` fallback
  - `overscroll-behavior: none` (prevents bounce/pull-to-refresh)
  - `-webkit-tap-highlight-color: transparent` (removes tap flash)

### 3. Tailwind Config Created (`tailwind.config.ts`)
- Content paths: `app/`, `components/`, `lib/`
- Extended spacing: `hitbox: '48px'`, `safe-top`, `safe-bottom` (env() values)
- Extended colors: `glass.light` (white/20), `glass.dark` (black/30)
- Plugin: `tailwindcss-safe-area`

### 4. Class Utility (`lib/utils.ts`)
- `cn()` function combining `clsx` + `twMerge` for safe class composition

### 5. Viewport Config (`app/layout.tsx`)
- Added `viewportFit: 'cover'` to Next.js `Viewport` export
- Added `width`, `initialScale`, `maximumScale`, `userScalable` to typed config

### 6. Progressive Enhancement (`lib/capabilities.ts`)
- `detectCapabilities()` — CSS.supports checks for backdrop-filter, gradients, color-mix
- `useReducedEffects()` hook — returns `true` when:
  - `prefers-reduced-motion: reduce` is active
  - Device is low-end (slow connection, ≤4GB RAM, ≤4 cores)
  - Browser lacks backdrop-filter or gradient support
- **No UA sniffing** — purely capability-based detection

## Git Commits
1. `75f53a1` — chore: add tailwind utility deps
2. `ed8191b` — style: add mobile viewport globals
3. `5e1bebe` — config: add tailwind tokens and safe-area plugin
4. `f1bb43e` — feat: add cn() utility, capabilities hook, viewport-fit=cover

## Issues Encountered
- Pre-commit test suite takes ~60s (workspace-level Python tests, not project-specific)
- `@next/swc` version mismatch warning (15.5.7 vs 15.5.11) — pre-existing, not caused by changes
- No Tailwind CSS itself installed (project uses custom CSS, not Tailwind utility classes yet) — config is ready for when Tailwind is added in Phase 2

## Deviations from Plan
- **No `postcss.config.js` or Tailwind CSS core installed** — the project doesn't use Tailwind for styling yet. The config file and plugin are ready for Phase 2 when Tailwind is integrated.
- Skipped `MobileShell` component — belongs in Phase 2/3 per migration plan.

## Next Steps (Phase 2)
1. Install and configure `next-themes` for dark/light mode
2. Map existing `TH` theme array to Tailwind CSS variables
3. Define gradient utilities (`bg-gradient-brand`, etc.)
4. Add `reduced-effects` CSS class with solid-color fallbacks
5. Consider installing Tailwind CSS core if moving to utility-first approach
