# Color System Refactoring Guide

## Overview

This document maps legacy theme object properties to CSS custom properties for the Lexicon color system migration.

## Color Mapping

### Legacy Theme Object (T)

| Legacy Property | CSS Variable | Purpose |
|-----------------|--------------|---------|
| `T.bg` | `--palette-bg-1` | Primary app background |
| `T.bg2` | `--palette-bg-2` | Secondary background (cards, panels) |
| `T.cl` | `--palette-bg-3` | Cell/surface background |
| `T.bd` | `--border-default` | Default border color |
| `T.a1` | `--palette-accent-1` | Primary accent (purple/main color) |
| `T.a2` | `--palette-accent-2` | Secondary accent (cyan/lime) |
| `T.a3` | `--palette-accent-3` | Tertiary accent (pink) |
| `T.a4` | `--palette-accent-4` | Warning/amber accent |
| `T.a5` | `--palette-accent-5` | Success/emerald accent |
| `T.gl` | `--palette-glow` | Glow color (rgba) |

### Legacy CLR Object

| Legacy Property | CSS Variable | Purpose |
|-----------------|--------------|---------|
| `CLR.text` | `--text-primary` | Main text color (82% opacity) |
| `CLR.textSoft` | `--text-secondary` | Secondary text (55% opacity) |
| `CLR.textMuted` | `--text-tertiary` | Muted text (40% opacity) |
| `CLR.textFaint` | `--text-disabled` | Faint text (25% opacity) |
| `CLR.textDim` | `--text-decorative` | Dim decorative (15% opacity) |

### Component-Specific Tokens

| Component | Legacy | CSS Variable |
|-----------|--------|--------------|
| Grid cell BG | `T.cl` | `--cell-bg` |
| Grid cell border | `T.bd` | `--cell-border` |
| Cell text | `CLR.text` | `--cell-text` |
| Selected cell BG | `T.a1` | `--cell-bg-selected` |
| Found cell BG | `T.a5` | `--cell-bg-found` |
| Button primary BG | `T.a1` | `--button-primary-bg` |
| Button text | varies | `--button-primary-text` |
| Badge BG | `T.bg2` | `--chip-bg` |
| Badge text | `CLR.textSoft` | `--chip-text` |

## Refactoring Pattern

### Before (Legacy)

```jsx
<div style={{
  background: T.cl,
  border: "1px solid " + T.bd,
  color: CLR.text,
  boxShadow: selected ? "0 0 10px " + T.gl : "none"
}}>
```

### After (CSS Variables with Feature Flag)

```jsx
<div style={USE_CSS_COLORS ? {
  background: cssVar('cell-bg'),
  border: "1px solid " + cssVar('cell-border'),
  color: cssVar('cell-text'),
  boxShadow: selected ? "0 0 10px " + cssVar('glow-color') : "none"
} : {
  background: T.cl,
  border: "1px solid " + T.bd,
  color: CLR.text,
  boxShadow: selected ? "0 0 10px " + T.gl : "none"
}}>
```

### Pattern for Gradients

Before:
```jsx
background: `linear-gradient(135deg, ${wa(T.a1)}, ${wa(T.a4)})`
```

After:
```jsx
background: USE_CSS_COLORS 
  ? cssVar('gradient-primary') 
  : `linear-gradient(135deg, ${wa(T.a1)}, ${wa(T.a4)})`
```

### Pattern for Color Manipulation (boostHex)

Before:
```jsx
const a1 = isColorLimitedBrowser ? boostHex(T.a1) : T.a1;
```

After:
```jsx
// CSS handles boosting via [data-simplified-rendering] attribute
const a1 = USE_CSS_COLORS 
  ? cssVar('palette-accent-1')
  : (isColorLimitedBrowser ? boostHex(T.a1) : T.a1);
```

## Component Refactoring Checklist

### High Priority (Most Visible, Color Issues)

- [ ] Grid cells (line ~827)
  - Cell background
  - Cell border
  - Cell text
  - Selected state
  - Found state
- [ ] App background (base style)
- [ ] Word chips (line ~909)
- [ ] Buttons (lines ~951, ~965)
- [ ] Progress bars

### Medium Priority

- [ ] Modal (line ~1217+)
- [ ] Toast notifications (line ~1209+)
- [ ] Stat badges (line ~977+)
- [ ] Achievement cards (line ~986+)
- [ ] Theme selector circles
- [ ] Timer badge
- [ ] XP bar

### Low Priority (Decorative)

- [ ] Orbs background decoration
- [ ] Confetti
- [ ] Particle effects
- [ ] Screen flash effects
- [ ] Category banner

## Known Instances to Refactor

Total color references found: **69 instances**

### By Component (estimated)

- Grid rendering: ~15 instances
- Buttons: ~10 instances
- Chips/badges: ~12 instances
- Modal: ~8 instances
- Stats/progress: ~8 instances
- Decorative effects: ~10 instances
- Theme selector: ~6 instances

## Helper Functions

```javascript
// Already added to Game.jsx:
const cssVar = (varName) => `var(--${varName})`;
const cssGradient = (varName, fallback) => fallback ? `var(--${fallback})` : cssVar(varName);
```

## Testing After Refactoring

1. Set `NEXT_PUBLIC_USE_CSS_COLORS=false` → Verify old system works
2. Set `NEXT_PUBLIC_USE_CSS_COLORS=true` → Verify new system works
3. Toggle between themes → Verify smooth switching
4. Test light/dark mode → Verify proper contrast
5. Test on Samsung Internet (real device) → Verify no color boost needed
6. Test on WhatsApp WebView → Verify rendering

## Notes

- Keep feature flag until 100% verified
- Each component should have conditional logic: `USE_CSS_COLORS ? newStyle : oldStyle`
- Never break existing functionality during refactor
- Test incrementally (refactor one component type, test, commit)
- Once verified, remove legacy code in Phase 5
