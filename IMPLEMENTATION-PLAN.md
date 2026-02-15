# Lexicon Color System Implementation Plan

## Overview

This document provides a step-by-step plan to migrate from the current hard-coded color system to the CSS custom properties architecture defined in `COLOR-ARCHITECTURE.md`.

**Goal:** Zero visual regression on modern browsers, improved rendering on Samsung Internet/WhatsApp WebView.

**Strategy:** Phased migration with feature flags, allowing rollback at any stage.

---

## Implementation Phases

### Phase 0: Preparation (1-2 hours)

**Goal:** Set up infrastructure without touching existing code.

#### Tasks

**0.1. Create theme directory structure**

```bash
mkdir -p themes
touch themes/tokens.css
touch themes/cosmic.css
touch themes/emerald.css
touch themes/abyss.css
touch themes/ember.css
touch themes/violet.css
touch themes/colors.js
touch themes/index.css
```

**0.2. Set up feature flag**

Add to `components/Game.jsx`:

```javascript
// At top of file, after imports
const USE_CSS_COLORS = process.env.NEXT_PUBLIC_USE_CSS_COLORS === 'true';
```

Add to `.env.local`:
```
NEXT_PUBLIC_USE_CSS_COLORS=false
```

**0.3. Create baseline screenshots**

```bash
# Capture current rendering for comparison
npm run dev
# Open localhost:3000
# Use browser DevTools → Capture screenshots
# Save as: baseline-theme-cosmic-dark.png, etc.
```

**Deliverables:**
- [ ] Directory structure created
- [ ] Feature flag configured
- [ ] Baseline screenshots captured (10 total: 5 themes × 2 modes)

---

### Phase 1: Define CSS Color Tokens (2-3 hours)

**Goal:** Create CSS variable definitions for all themes without applying them.

#### 1.1. Create Semantic Tokens

**File:** `themes/tokens.css`

```css
/**
 * Semantic color tokens for Lexicon game
 * These tokens are theme-agnostic and map to palette values
 */

:root {
  /* === SURFACE COLORS === */
  --surface-app: var(--palette-bg-1);
  --surface-primary: var(--palette-bg-2);
  --surface-secondary: var(--palette-bg-3);
  --surface-tertiary: var(--palette-bg-4, var(--palette-bg-3));
  --surface-overlay: var(--palette-bg-2);
  
  /* === TEXT COLORS === */
  /* These are defined per color scheme, not per theme */
  --text-primary: rgba(255,255,255,.82);
  --text-secondary: rgba(255,255,255,.55);
  --text-tertiary: rgba(255,255,255,.4);
  --text-disabled: rgba(255,255,255,.25);
  --text-decorative: rgba(255,255,255,.15);
  --text-on-primary: #ffffff;
  --text-on-surface: var(--text-primary);
  
  /* === BORDER COLORS === */
  --border-default: rgba(255,255,255,.12);
  --border-strong: rgba(255,255,255,.24);
  --border-subtle: rgba(255,255,255,.06);
  
  /* === BRAND/ACCENT COLORS === */
  --color-primary: var(--palette-accent-1);
  --color-primary-hover: var(--palette-accent-1-hover, var(--palette-accent-1));
  --color-secondary: var(--palette-accent-2);
  --color-tertiary: var(--palette-accent-3);
  
  /* === SEMANTIC COLORS === */
  --color-success: var(--palette-accent-5);
  --color-warning: var(--palette-accent-4);
  --color-error: #f87171;
  --color-info: var(--palette-accent-2);
  
  /* === COMPONENT TOKENS === */
  /* Grid cells */
  --cell-bg: var(--surface-secondary);
  --cell-bg-hover: var(--surface-tertiary);
  --cell-bg-selected: var(--color-primary);
  --cell-bg-found: var(--color-success);
  --cell-border: var(--border-subtle);
  --cell-text: var(--text-primary);
  --cell-text-selected: var(--text-on-primary);
  --cell-text-found: var(--text-on-primary);
  
  /* Buttons */
  --button-primary-bg: var(--color-primary);
  --button-primary-text: var(--text-on-primary);
  --button-primary-border: transparent;
  --button-secondary-bg: var(--surface-primary);
  --button-secondary-text: var(--text-secondary);
  --button-secondary-border: var(--border-default);
  
  /* Badges/Chips */
  --chip-bg: var(--surface-primary);
  --chip-bg-active: var(--color-success);
  --chip-text: var(--text-secondary);
  --chip-text-active: var(--text-on-primary);
  --chip-border: var(--border-default);
  
  /* Modal/Overlay */
  --modal-bg: var(--surface-primary);
  --modal-border: var(--border-default);
  --overlay-backdrop: rgba(0,0,0,.6);
  
  /* Glow/Shadow */
  --glow-color: var(--palette-glow);
  --shadow-default: 0 2px 8px rgba(0,0,0,.15);
  --shadow-strong: 0 4px 20px rgba(0,0,0,.3);
}

/* === LIGHT MODE OVERRIDES === */
@media (prefers-color-scheme: light) {
  :root {
    /* Invert text colors for light backgrounds */
    --text-primary: rgba(0,0,0,.87);
    --text-secondary: rgba(0,0,0,.6);
    --text-tertiary: rgba(0,0,0,.45);
    --text-disabled: rgba(0,0,0,.25);
    --text-decorative: rgba(0,0,0,.12);
    --text-on-primary: #ffffff;
    
    /* Invert borders */
    --border-default: rgba(0,0,0,.12);
    --border-strong: rgba(0,0,0,.24);
    --border-subtle: rgba(0,0,0,.06);
    
    /* Adjust shadows */
    --shadow-default: 0 2px 8px rgba(0,0,0,.08);
    --shadow-strong: 0 4px 20px rgba(0,0,0,.15);
    
    /* Overlay backdrop lighter */
    --overlay-backdrop: rgba(0,0,0,.4);
  }
}

/* === HIGH CONTRAST MODE === */
@media (prefers-contrast: high) {
  :root {
    --text-primary: rgba(255,255,255,1);
    --text-secondary: rgba(255,255,255,.85);
    --border-default: rgba(255,255,255,.5);
    --border-strong: rgba(255,255,255,.75);
  }
}

@media (prefers-color-scheme: light) and (prefers-contrast: high) {
  :root {
    --text-primary: rgba(0,0,0,1);
    --text-secondary: rgba(0,0,0,.85);
    --border-default: rgba(0,0,0,.5);
    --border-strong: rgba(0,0,0,.75);
  }
}
```

#### 1.2. Define Theme Palettes

**File:** `themes/cosmic.css`

```css
[data-theme="cosmic"] {
  /* === DARK MODE PALETTE (Default) === */
  --palette-bg-1: #080b20;
  --palette-bg-2: #0e1235;
  --palette-bg-3: #161d4a;
  --palette-bg-4: #1c2456;
  
  --palette-accent-1: #c084fc; /* Purple */
  --palette-accent-1-hover: #d8b4fe;
  --palette-accent-2: #67e8f9; /* Cyan */
  --palette-accent-3: #ff6b9d; /* Pink */
  --palette-accent-4: #fbbf24; /* Amber */
  --palette-accent-5: #34d399; /* Emerald */
  
  --palette-glow: rgba(192,132,252,.45);
  
  /* Gradient stops for advanced effects */
  --gradient-primary: linear-gradient(135deg, var(--palette-accent-1), var(--palette-accent-3), var(--palette-accent-2));
}

/* === LIGHT MODE PALETTE === */
[data-theme="cosmic"][data-color-scheme="light"] {
  --palette-bg-1: #f5f3ff; /* Lavender tint */
  --palette-bg-2: #ffffff;
  --palette-bg-3: #ede9fe;
  --palette-bg-4: #e0d5f7;
  
  /* Adjust accents for contrast on light background */
  --palette-accent-1: #9333ea; /* Darker purple */
  --palette-accent-1-hover: #7c3aed;
  --palette-accent-2: #0891b2; /* Darker cyan */
  --palette-accent-3: #e11d48; /* Darker pink */
  --palette-accent-4: #d97706; /* Darker amber */
  --palette-accent-5: #059669; /* Darker emerald */
  
  --palette-glow: rgba(147,51,234,.25);
}

/* === SIMPLIFIED RENDERING (Samsung, WhatsApp) === */
[data-theme="cosmic"][data-simplified-rendering="true"] {
  /* Use higher luminance values for better visibility */
  --palette-accent-1: #d8b4fe;
  --palette-accent-2: #7dd3fc;
  --palette-accent-3: #fda4af;
  --palette-accent-4: #fcd34d;
  --palette-accent-5: #6ee7b7;
}
```

**Repeat for other themes:** Create `emerald.css`, `abyss.css`, `ember.css`, `violet.css` with similar structure.

#### 1.3. Create Theme Index

**File:** `themes/index.css`

```css
@import './tokens.css';
@import './cosmic.css';
@import './emerald.css';
@import './abyss.css';
@import './ember.css';
@import './violet.css';
```

#### 1.4. Export JavaScript Theme Metadata

**File:** `themes/colors.js`

```javascript
/**
 * Theme metadata for Lexicon
 * Color values are now defined in CSS; this file only exports theme names/labels
 */

export const themes = [
  { id: 'cosmic', name: 'Cosmic', emoji: '🌌', cssClass: 'cosmic' },
  { id: 'emerald', name: 'Emerald', emoji: '🌿', cssClass: 'emerald' },
  { id: 'abyss', name: 'Abyss', emoji: '🌊', cssClass: 'abyss' },
  { id: 'ember', name: 'Ember', emoji: '🔥', cssClass: 'ember' },
  { id: 'violet', name: 'Violet', emoji: '💜', cssClass: 'violet' },
];

export const defaultTheme = 'cosmic';

/**
 * Get computed color value from CSS custom property
 * @param {string} varName - CSS variable name (e.g., '--color-primary')
 * @returns {string} - Resolved color value
 */
export function getCSSColor(varName) {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
}

/**
 * Legacy compatibility: Get theme object with color values
 * @deprecated Use CSS variables directly instead
 */
export function getLegacyTheme(themeId) {
  return {
    name: themes.find(t => t.id === themeId)?.name || 'Cosmic',
    bg: getCSSColor('--palette-bg-1'),
    bg2: getCSSColor('--palette-bg-2'),
    cl: getCSSColor('--palette-bg-3'),
    a1: getCSSColor('--palette-accent-1'),
    a2: getCSSColor('--palette-accent-2'),
    a3: getCSSColor('--palette-accent-3'),
    a4: getCSSColor('--palette-accent-4'),
    a5: getCSSColor('--palette-accent-5'),
  };
}
```

**Deliverables:**
- [ ] `tokens.css` created with semantic tokens
- [ ] All 5 theme CSS files created
- [ ] `index.css` imports all themes
- [ ] `colors.js` exports theme metadata

---

### Phase 2: Integrate CSS Variables into App (1-2 hours)

**Goal:** Load CSS theme files and set data attributes without changing component code.

#### 2.1. Import Theme CSS

**File:** `app/globals.css`

```css
@import '../themes/index.css';

:root {
  color-scheme: light dark;
}

body {
  margin: 0;
  padding: 0;
  background: var(--surface-app);
  color: var(--text-primary);
}
```

#### 2.2. Add Theme Provider Logic

**File:** `app/layout.tsx`

```tsx
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ThemeScript } from './ThemeScript'

export const metadata: Metadata = {
  title: 'Lexicon - Word Search Game',
  description: 'A modern word search puzzle game with daily challenges',
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-theme="cosmic">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  )
}
```

**File:** `app/ThemeScript.tsx`

```tsx
/**
 * Inline script to set theme and color scheme BEFORE first paint
 * Prevents flash of unstyled content (FOUC)
 */
export function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            // Detect color scheme preference
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            const colorScheme = prefersDark ? 'dark' : 'light';
            
            // Detect simplified rendering (no user-agent sniffing!)
            const supportsAdvanced = CSS.supports('background-clip', 'text') 
              && CSS.supports('mix-blend-mode', 'screen');
            
            // Apply data attributes
            document.documentElement.setAttribute('data-color-scheme', colorScheme);
            document.documentElement.setAttribute('data-simplified-rendering', !supportsAdvanced);
            
            // Restore saved theme (if any)
            const savedTheme = localStorage.getItem('lexicon-theme');
            if (savedTheme) {
              document.documentElement.setAttribute('data-theme', savedTheme);
            }
          })();
        `,
      }}
    />
  );
}
```

#### 2.3. Update Theme Switching Logic

**File:** `components/Game.jsx` (modifications only)

```javascript
// Add near top with other state
const [cssTheme, setCssTheme] = useState('cosmic'); // CSS theme ID

// Modify theme switching
const switchTheme = (newThemeIndex) => {
  setTi(newThemeIndex); // Keep old index for compatibility
  
  if (USE_CSS_COLORS) {
    const themeId = ['cosmic', 'emerald', 'abyss', 'ember', 'violet'][newThemeIndex];
    setCssTheme(themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    localStorage.setItem('lexicon-theme', themeId);
  }
};
```

**Deliverables:**
- [ ] `globals.css` imports theme CSS
- [ ] `ThemeScript.tsx` sets data attributes before paint
- [ ] Theme switching updates `data-theme` attribute
- [ ] No visual changes yet (CSS vars not used in components)

---

### Phase 3: Refactor Components to Use CSS Variables (4-6 hours)

**Goal:** Replace all hard-coded theme references with CSS custom properties.

#### 3.1. Create Helper Functions

**File:** `components/Game.jsx` (add near top)

```javascript
/**
 * Helper to use CSS variable in inline styles
 * @param {string} varName - CSS variable name (e.g., 'color-primary')
 * @returns {string} - 'var(--color-primary)'
 */
const cssVar = (varName) => `var(--${varName})`;

/**
 * Helper for rgba with CSS variable
 * @param {string} varName - CSS variable name
 * @param {number} alpha - Alpha value (0-1)
 * @returns {string} - 'rgba(var(--color-primary-rgb), 0.5)'
 */
const cssVarAlpha = (varName, alpha) => {
  // Requires defining --color-primary-rgb: 192,132,252 in CSS
  return `rgba(var(--${varName}-rgb), ${alpha})`;
};
```

#### 3.2. Refactor Inline Styles (Iterative)

**Strategy:** Replace one component type at a time, test, commit.

**Example: Grid Cells**

Before:
```jsx
<div style={{
  background: T.cl,
  border: "1px solid " + T.bd,
  color: CLR.text,
  boxShadow: selected ? "0 0 10px " + T.gl : "none"
}}>
```

After (with feature flag):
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

**Component refactor order:**

1. **Grid cells** (line ~827) - Most critical for color issues
2. **Buttons** (line ~951, ~965) - Common component
3. **Word chips** (line ~909) - High visibility
4. **Modal** (line ~1217+) - Complex gradients
5. **Toast notifications** (line ~1209+) - Short-lived, lower priority
6. **Stat badges** (line ~977+) - Decorative
7. **Achievement cards** (line ~986+) - Decorative

#### 3.3. Handle Gradients

**Before:**
```javascript
background: `linear-gradient(135deg, ${wa(T.a1)}, ${wa(T.a4)})`
```

**After:**
```javascript
background: USE_CSS_COLORS 
  ? cssVar('gradient-primary') 
  : `linear-gradient(135deg, ${wa(T.a1)}, ${wa(T.a4)})`
```

**Define in CSS:**
```css
[data-theme="cosmic"] {
  --gradient-primary: linear-gradient(135deg, var(--palette-accent-1), var(--palette-accent-4));
}

/* Fallback for simplified rendering */
[data-theme="cosmic"][data-simplified-rendering="true"] {
  --gradient-primary: var(--palette-accent-1); /* Solid color */
}
```

#### 3.4. Remove `boostHex` Usage

**Critical:** When `USE_CSS_COLORS` is true, never call `boostHex()`.

Before:
```javascript
const a1 = isColorLimitedBrowser ? boostHex(t.a1) : t.a1;
```

After:
```javascript
const a1 = USE_CSS_COLORS 
  ? cssVar('palette-accent-1') // CSS handles boosting via [data-simplified-rendering]
  : (isColorLimitedBrowser ? boostHex(t.a1) : t.a1);
```

**Deliverables:**
- [ ] All grid cells use CSS variables
- [ ] All buttons use CSS variables
- [ ] All text colors use CSS variables
- [ ] Gradients defined in CSS
- [ ] `boostHex` bypassed when `USE_CSS_COLORS=true`
- [ ] Visual regression test passes (compare with baseline)

---

### Phase 4: Testing & Validation (2-3 hours)

**Goal:** Ensure new system works correctly across all browsers and themes.

#### 4.1. Enable CSS Colors

**File:** `.env.local`
```
NEXT_PUBLIC_USE_CSS_COLORS=true
```

Restart dev server.

#### 4.2. Visual Regression Testing

**Tool:** Use Playwright or Percy for automated screenshot comparison.

**Manual testing checklist:**

- [ ] **Cosmic theme - Dark mode**
  - Grid colors match baseline
  - Gradients render (or fall back gracefully)
  - Text contrast acceptable
  
- [ ] **Cosmic theme - Light mode**
  - Background inverts to light
  - Accents remain vibrant
  - Text is dark, readable
  
- [ ] **All 5 themes - Dark mode**
  - Each theme's accent colors distinct
  - No washed-out or over-saturated colors
  
- [ ] **Samsung Internet** (real device or BrowserStack)
  - Colors vibrant without boost
  - No color distortion
  - Gradients fall back to solid if needed
  
- [ ] **WhatsApp WebView** (share link, open in-app)
  - Colors render correctly
  - No overly dark or light cells
  
- [ ] **Theme switching**
  - Smooth transition (<100ms)
  - No flicker or flash of unstyled content
  - Persistence works (reload preserves theme)

#### 4.3. Accessibility Testing

**Tool:** axe DevTools or Lighthouse

- [ ] All text/background pairs meet WCAG AA (4.5:1)
- [ ] Focus indicators visible
- [ ] High contrast mode works

#### 4.4. Performance Testing

**Metrics:**
- Time to first paint (should be unchanged)
- Theme switch duration (<100ms)
- Memory usage (CSS vars are negligible)

**Baseline:** Current system - ~50ms initial render
**Target:** New system - <55ms initial render (within 10% tolerance)

**Deliverables:**
- [ ] All 5 themes pass visual regression
- [ ] Samsung Internet renders correctly
- [ ] WhatsApp WebView renders correctly
- [ ] Accessibility audit passes
- [ ] Performance within tolerance

---

### Phase 5: Cleanup & Documentation (1-2 hours)

**Goal:** Remove old code, update docs, finalize migration.

#### 5.1. Remove Legacy Code

Once `USE_CSS_COLORS=true` is validated in production:

**Delete from `components/Game.jsx`:**
- [ ] `boostHex()` function (line ~268)
- [ ] `TH` array hard-coded themes (line ~247)
- [ ] `CLR` object (line ~350)
- [ ] `isColorLimitedBrowser` detection (line ~355)
- [ ] `wa()` wrapper function (line ~386)
- [ ] Feature flag conditional logic

**Update:**
- [ ] All `T.a1` → `cssVar('palette-accent-1')`
- [ ] All `CLR.text` → `cssVar('text-primary')`

#### 5.2. Update Documentation

**File:** `README.md` - Add section:

```markdown
## Theming

Lexicon uses CSS custom properties for theming. Colors are defined in `themes/` directory.

### Adding a New Theme

1. Create `themes/mytheme.css`:
   ```css
   [data-theme="mytheme"] {
     --palette-bg-1: #yourcolor;
     /* ... */
   }
   ```

2. Import in `themes/index.css`:
   ```css
   @import './mytheme.css';
   ```

3. Add to `themes/colors.js`:
   ```javascript
   { id: 'mytheme', name: 'My Theme', emoji: '🎨', cssClass: 'mytheme' }
   ```

### Color Tokens

Semantic tokens are defined in `themes/tokens.css`. Use these in components:
- `--color-primary` - Main brand color
- `--text-primary` - Main text color
- `--surface-primary` - Main background

See `COLOR-ARCHITECTURE.md` for full token reference.
```

**File:** `CHANGELOG.md` - Add entry:

```markdown
## [v2.0.0] - 2026-02-XX

### Changed
- **BREAKING:** Migrated to CSS custom properties for theming
- **BREAKING:** Removed `boostHex()` color manipulation
- Improved color rendering in Samsung Internet and WhatsApp WebView
- Added light mode support for all themes

### Added
- CSS-based theme system with semantic color tokens
- Automatic color scheme detection (light/dark)
- High contrast mode support
- Progressive enhancement for gradient effects

### Removed
- Hard-coded theme objects in JavaScript
- User-agent based browser detection
- Color saturation/lightness boosting

### Migration Guide
See `COLOR-ARCHITECTURE.md` and `IMPLEMENTATION-PLAN.md` for details.
```

#### 5.3. Code Review Checklist

Before merging:

- [ ] No hard-coded color values in JSX
- [ ] All `style` props use `cssVar()` or `var(--token)`
- [ ] No references to `T.a1`, `T.bg`, `CLR.text`, etc.
- [ ] Feature flag removed
- [ ] Tests pass
- [ ] Documentation updated

**Deliverables:**
- [ ] Legacy code removed
- [ ] Documentation updated
- [ ] Code review completed
- [ ] Ready for production deployment

---

## Rollback Plan

If issues arise in production:

### Immediate Rollback (< 5 minutes)

**Option 1:** Revert environment variable
```bash
# .env.production
NEXT_PUBLIC_USE_CSS_COLORS=false
```

Redeploy. App uses old theme system.

**Option 2:** Git revert
```bash
git revert <migration-commit-hash>
git push
```

### Gradual Rollback

If only specific browsers have issues:

```javascript
// Add emergency override
const USE_CSS_COLORS = process.env.NEXT_PUBLIC_USE_CSS_COLORS === 'true'
  && !navigator.userAgent.includes('ProblematicBrowser');
```

This allows testing old system for specific user agents while keeping new system for others.

---

## Monitoring & Validation

### Production Metrics

After deployment, monitor:

**Error tracking:**
- CSS variable not defined errors
- Contrast ratio violations
- Rendering glitches

**User feedback:**
- "Colors look wrong" reports
- Browser-specific issues
- Theme switching bugs

**Analytics:**
- Theme usage distribution
- Light vs dark mode split
- Browser breakdown (to catch edge cases)

### A/B Testing (Optional)

Roll out to 10% of users first:

```javascript
const USE_CSS_COLORS = process.env.NEXT_PUBLIC_USE_CSS_COLORS === 'true'
  && (Math.random() < 0.1); // 10% of users
```

Collect feedback, iterate, then roll out to 100%.

---

## Timeline

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| 0. Preparation | 1-2 hours | None |
| 1. Define CSS Tokens | 2-3 hours | Phase 0 |
| 2. Integrate CSS | 1-2 hours | Phase 1 |
| 3. Refactor Components | 4-6 hours | Phase 2 |
| 4. Testing | 2-3 hours | Phase 3 |
| 5. Cleanup | 1-2 hours | Phase 4 |
| **Total** | **11-18 hours** | |

**Realistic estimate:** 2-3 working days with testing and review.

---

## Success Criteria

**Must have:**
- [ ] Zero visual regression on Chrome/Safari/Firefox (desktop & mobile)
- [ ] Improved color rendering in Samsung Internet (no boost needed)
- [ ] Improved color rendering in WhatsApp WebView
- [ ] All 5 themes work in light and dark mode
- [ ] WCAG AA contrast compliance
- [ ] Performance within 10% of baseline

**Nice to have:**
- [ ] Smooth theme transitions (CSS transitions on `var()`)
- [ ] User-created custom themes (future enhancement)
- [ ] Reduced CSS bundle size (vs inline styles)

---

## Risk Mitigation

### Risk: Visual Regression

**Mitigation:**
- Comprehensive screenshot testing before/after
- Feature flag allows instant rollback
- Phased rollout (10% → 50% → 100%)

### Risk: Browser Compatibility

**Mitigation:**
- CSS custom properties supported in 95%+ browsers (IE11 excluded)
- Fallback to old system via feature flag
- Progressive enhancement ensures graceful degradation

### Risk: Performance Degradation

**Mitigation:**
- CSS vars are fast (browser-optimized)
- Benchmark before/after
- Monitor production metrics

### Risk: Theme Switching Breaks

**Mitigation:**
- Test all 5 themes × 2 modes = 10 combinations
- Persistence tested (localStorage)
- Fallback to default theme if invalid

---

## Post-Launch Tasks

After successful migration:

1. **Deprecate legacy theme objects** - Remove from exports
2. **Document theming API** - For contributors/future devs
3. **Consider dynamic themes** - User-customizable colors
4. **Optimize CSS delivery** - Critical CSS inline, rest deferred
5. **Add theme preview** - Screenshot generator for each theme

---

## Questions & Support

**For implementation questions:**
- See `COLOR-ARCHITECTURE.md` for design rationale
- Check `themes/tokens.css` for token reference
- Review `themes/colors.js` for theme metadata

**For issues during migration:**
- Enable feature flag: `NEXT_PUBLIC_USE_CSS_COLORS=false`
- Restore baseline: `git checkout main -- themes/`
- Consult CSS custom properties docs: [MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)

---

## Conclusion

This plan provides a safe, incremental path to migrate Lexicon's color system from hard-coded JavaScript to CSS custom properties. The feature flag system allows rollback at any stage, and the phased approach minimizes risk.

**Key benefits of this migration:**
1. **Better rendering:** No more color boost hacks
2. **Light mode support:** Built-in via media queries
3. **Maintainability:** Change colors in CSS, not JavaScript
4. **Accessibility:** WCAG-compliant tokens
5. **Performance:** Browser-optimized CSS variables

Next step: Begin Phase 0 (Preparation).
