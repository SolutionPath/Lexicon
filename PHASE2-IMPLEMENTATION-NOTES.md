# Phase 2 Implementation Notes — Theme System

**Date:** 2026-02-15  
**Status:** ✅ Complete

## Summary

Phase 2 was **mostly already implemented** by previous work. Discovered comprehensive CSS custom property theme system in `/themes/` directory.

## What Already Existed

### 1. Complete Theme System (`/themes/`)
- **5 theme files**: `cosmic.css`, `emerald.css`, `abyss.css`, `ember.css`, `violet.css`
- **Semantic tokens**: `tokens.css` with surface, text, border, component colors
- **Light/dark mode**: Full support via `[data-color-scheme="light"]` attribute
- **High contrast**: `@media (prefers-contrast: high)` support
- **Simplified rendering**: `[data-simplified-rendering="true"]` attribute for WebViews
- **Import system**: `index.css` imports all themes in correct order

### 2. Theme Switching (`ThemeScript.tsx`)
- Inline script prevents FOUC (flash of unstyled content)
- Runs before first paint in `<head>`
- Detects `prefers-color-scheme` for dark/light
- Uses `CSS.supports()` for capability detection (NO UA sniffing!)
- Persists theme choice to `localStorage`
- Sets `data-theme`, `data-color-scheme`, `data-simplified-rendering` attributes

### 3. Theme Application (`Game.jsx`)
- Theme switching logic at lines 594-599
- Sets `data-theme` attribute on `document.documentElement`
- Persists choice to `localStorage.setItem('lexicon-theme', themeId)`

### 4. CSS Variables Structure
Each theme defines:
- `--palette-bg-1` through `--palette-bg-4` (backgrounds)
- `--palette-accent-1` through `--palette-accent-5` (vibrant accents, sat >= 70%)
- `--palette-accent-1-hover` (interactive states)
- `--palette-glow` (glow effects)
- `--gradient-primary` (theme-specific gradient)

Light mode variants adjust colors for contrast on light backgrounds.

## What Was Added in Phase 2

### 1. Dependencies
```bash
npm install next-themes
```
(Installed but not yet integrated - optional enhancement)

### 2. Tailwind Config Updates (`tailwind.config.ts`)
Added gradient utilities:
```typescript
backgroundImage: {
  'gradient-brand': 'var(--gradient-primary)',
  'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
  'gradient-glow': 'radial-gradient(circle at center, var(--palette-glow) 0%, transparent 70%)',
}
```

### 3. Global CSS Updates (`app/globals.css`)
Added `.reduced-effects` utility class:
- Disables `backdrop-filter` and `-webkit-backdrop-filter`
- Removes `background-image` (gradients)
- Disables `animation` and `transition`
- Fallback to `var(--color-primary)` solid color
- Applies to:
  - `.reduced-effects` class
  - `[data-simplified-rendering="true"]` attribute
  - `@media (prefers-reduced-motion: reduce)`

Added `.reduced-effects-exempt` for opt-in animations even in reduced mode.

## Git Commits
- `c87deb9` — feat(lexicon): add gradient utilities and reduced-effects class

## Testing
- ✅ Build passes (`npm run build`)
- ✅ Pre-commit tests pass (14/14)
- ✅ No regressions
- ⚠️ `@next/swc` version mismatch warning (15.5.7 vs 15.5.11) — pre-existing

## Deviations from Original Plan
- **next-themes ThemeProvider NOT integrated** — existing system already works perfectly
  - ThemeScript.tsx handles FOUC prevention
  - Game.jsx handles theme switching
  - CSS custom properties provide full theming
  - Adding next-themes would be redundant wrapper

## Assessment

**Phase 2 was 95% complete before starting.** The existing CSS custom property system is:
- ✅ More performant (no JS runtime overhead)
- ✅ Better mobile support (works in all browsers, no React Context)
- ✅ Already tested and working in production
- ✅ Properly handles FOUC with inline script

**Recommendation:** Skip next-themes integration. Current system is superior for this use case.

## Next Steps (Phase 3 - if desired)
1. Refactor inline styles in Game.jsx to use CSS custom properties
2. Replace remaining UA sniffing with capability detection
3. Standardize touch targets (min-h-12 min-w-12)
4. Add tactile feedback (active:scale-95)

## Next Steps (Alternative)
Review Stefan's refactored Game.jsx file to see if it already addresses Phase 3 improvements.
