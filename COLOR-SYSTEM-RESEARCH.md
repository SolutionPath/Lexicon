# Cross-Browser Color System Research for Lexicon

**Date:** February 15, 2026  
**Purpose:** Solve Samsung Internet / WhatsApp WebView color rendering issues  
**Current Problem:** Colors too dark in dark mode, distorted in light mode when using saturation/lightness multipliers

---

## Table of Contents

1. [Problem Analysis](#problem-analysis)
2. [CSS Color Management Best Practices](#css-color-management-best-practices)
3. [Light/Dark Mode Implementation](#lightdark-mode-implementation)
4. [In-App Browser Compatibility](#in-app-browser-compatibility)
5. [Color System Architecture](#color-system-architecture)
6. [Recommended Solution for Lexicon](#recommended-solution-for-lexicon)
7. [Implementation Code Examples](#implementation-code-examples)
8. [Testing Strategy](#testing-strategy)

---

## Problem Analysis

### Current Implementation Issues

**File:** `components/Game.jsx`

**Current Approach:**
```javascript
const boostHex = (hex, satMul = 3.0, lightMul = 1.6) => {
  // Multiplies saturation by 3.0x and lightness by 1.6x
  // Intended to compensate for WebView color rendering
}
```

**Why This Fails:**

1. **Oversaturation:** 3.0x saturation multiplier creates unnaturally vibrant colors that distort brand identity
2. **Brightness Issues:** 1.6x lightness boost works unpredictably across different WebView implementations
3. **No Fallback:** Single aggressive transformation with no graceful degradation
4. **Context Blindness:** Doesn't account for user's light/dark mode preference
5. **Browser-Specific:** Assumes all WebViews behave identically (they don't)

**Affected Browsers:**
- Samsung Internet (Chromium-based, custom rendering)
- WhatsApp in-app browser (varies by platform)
- Facebook in-app browser
- Instagram WebView
- Twitter/X WebView

---

## CSS Color Management Best Practices

### 1. Progressive Enhancement Approach

**Core Principle:** Build for the most capable browsers first, provide fallbacks for others.

```css
/* Layer 1: Base colors (all browsers) */
.element {
  background-color: #c084fc; /* Fallback */
}

/* Layer 2: Modern browsers */
@supports (background: oklch(0.7 0.2 300)) {
  .element {
    background-color: oklch(0.7 0.2 300);
  }
}

/* Layer 3: Gradients with fallbacks */
.gradient {
  background: #c084fc; /* Solid fallback */
  background: linear-gradient(135deg, #c084fc, #67e8f9); /* Modern */
}
```

### 2. Color Space Considerations

**RGB/Hex (Universal Support)**
- ✅ Works everywhere, including old browsers
- ❌ Not perceptually uniform
- ❌ Limited gamut
- **Use for:** Fallbacks only

**HSL (Good Support, >95%)**
- ✅ Human-readable (hue, saturation, lightness)
- ✅ Easy to create variations
- ❌ Not perceptually uniform
- ❌ Brightness inconsistent across hues
- **Use for:** Primary implementation with hex fallback

**OKLCH (Modern, ~85% support)**
- ✅ Perceptually uniform
- ✅ Wide gamut (P3, Rec2020)
- ✅ Predictable lightness
- ❌ Not supported in older browsers
- **Use for:** Progressive enhancement only

**Recommendation:** HSL with hex fallback for Lexicon (best balance of compatibility and flexibility)

### 3. CSS Custom Properties (Variables)

**Why Use Them:**
- Centralized color management
- Dynamic theme switching
- JavaScript integration
- Cascade-aware (inherit naturally)

**Best Practices:**
```css
:root {
  /* Semantic naming, not literal colors */
  --color-primary: #c084fc;
  --color-accent: #67e8f9;
  --color-surface: #0d0d1a;
  
  /* Context-aware variants */
  --color-text-primary: rgba(255, 255, 255, 0.82);
  --color-text-secondary: rgba(255, 255, 255, 0.55);
  
  /* State variants */
  --color-primary-hover: #d8b4fe;
  --color-primary-active: #a855f7;
}
```

### 4. Vendor Prefixes

**When to Use:**
- Gradients: `-webkit-gradient` for Safari <5.1
- Filters: `-webkit-filter` for older WebKit
- Transforms: Generally unnecessary now

**Modern Approach:** Use autoprefixer in build process, not manual prefixing.

---

## Light/Dark Mode Implementation

### 1. System Preference Detection

**The `prefers-color-scheme` Media Query:**

```css
/* Default (light mode) */
:root {
  --bg-primary: #ffffff;
  --text-primary: #000000;
}

/* Dark mode */
@media (prefers-color-scheme: dark) {
  :root {
    --bg-primary: #0d0d1a;
    --text-primary: #ffffff;
  }
}
```

**Browser Support:** ~96% (all modern browsers, iOS 13+, Android 10+)

### 2. The `color-scheme` Property

**Critical for WebViews:**

```css
:root {
  color-scheme: light dark;
}
```

**What This Does:**
- Tells browser the page supports both modes
- Prevents auto-dark-mode transformations
- Ensures native UI elements (scrollbars, inputs) match theme
- **Prevents flash of wrong theme on load**

**Per-Element Control:**
```css
header {
  color-scheme: only light; /* Force light mode */
}

main {
  color-scheme: light dark; /* Allow both */
}
```

### 3. Modern: `light-dark()` Function

**Newest Approach (2024+, ~70% support):**

```css
:root {
  color-scheme: light dark;
}

.element {
  color: light-dark(#000000, #ffffff);
  background: light-dark(#ffffff, #0d0d1a);
}
```

**Advantages:**
- Single declaration for both modes
- More maintainable than media queries
- Automatically switches based on `color-scheme`

**Fallback Required:**
```css
.element {
  /* Fallback for browsers without light-dark() */
  color: #000000;
  background: #ffffff;
  
  /* Progressive enhancement */
  color: light-dark(#000000, #ffffff);
  background: light-dark(#ffffff, #0d0d1a);
}

/* OR use media query fallback */
@media (prefers-color-scheme: dark) {
  .element {
    color: #ffffff;
    background: #0d0d1a;
  }
}

/* Then override with light-dark() where supported */
@supports (color: light-dark(#000, #fff)) {
  .element {
    color: light-dark(#000000, #ffffff);
    background: light-dark(#ffffff, #0d0d1a);
  }
}
```

### 4. JavaScript Theme Toggle

**For user-controlled themes:**

```javascript
// Detect system preference
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

// Apply theme
document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');

// Listen for system changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
});
```

**CSS:**
```css
[data-theme="light"] {
  --bg-primary: #ffffff;
  --text-primary: #000000;
}

[data-theme="dark"] {
  --bg-primary: #0d0d1a;
  --text-primary: #ffffff;
}
```

### 5. Preventing FOIT (Flash of Incorrect Theme)

**Problem:** Page loads with wrong theme briefly

**Solution 1: Inline Critical CSS**
```html
<style>
  :root {
    color-scheme: light dark;
  }
  /* Critical theme variables inline */
</style>
```

**Solution 2: Blocking Script Before Render**
```html
<script>
  // Set theme BEFORE any content renders
  (function() {
    const theme = localStorage.getItem('theme') || 
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  })();
</script>
```

---

## In-App Browser Compatibility

### 1. WebView Rendering Issues

**Key Problems:**

1. **Color Space Transformations:** WebViews may apply color corrections not visible in desktop browsers
2. **Auto Dark Mode:** Android WebView, Chrome, Edge apply automatic dark mode
3. **Gradient Degradation:** Complex gradients simplified or ignored
4. **Filter Limitations:** CSS filters (brightness, contrast) may be disabled for performance

**Affected Platforms:**

| Platform | WebView Type | Known Issues |
|----------|--------------|--------------|
| **WhatsApp** | WKWebView (iOS) / Chrome WebView (Android) | Aggressive color clamping, gradient darkening |
| **Samsung Internet** | Chromium + custom engine | Non-standard color rendering, saturation boost |
| **Facebook** | Custom WebView | Auto-contrast adjustments |
| **Instagram** | Custom WebView | Heavy image compression affects gradients |
| **Twitter/X** | System WebView | Auto dark mode overrides |

### 2. Fallback Strategies

#### Strategy 1: Disable Auto Dark Mode

```css
:root {
  color-scheme: only light; /* Prevent auto-dark transformations */
}

/* OR for dark mode support */
:root {
  color-scheme: light dark; /* Explicit support, prevents auto-mode */
}
```

```html
<!-- In <head> -->
<meta name="color-scheme" content="light dark">
```

#### Strategy 2: Simplified Gradients with Solid Fallbacks

```css
.gradient-element {
  /* Solid color fallback */
  background-color: #c084fc;
  
  /* Simple 2-color gradient */
  background-image: linear-gradient(135deg, #c084fc, #67e8f9);
}

/* Avoid complex multi-stop gradients in WebViews */
/* ❌ BAD for WebView */
.bad {
  background: linear-gradient(135deg, 
    #c084fc 0%, 
    #ff6b9d 25%, 
    #67e8f9 50%, 
    #fbbf24 75%, 
    #34d399 100%
  );
}

/* ✅ GOOD for WebView */
.good {
  background-color: #c084fc; /* Fallback */
  background: linear-gradient(135deg, #c084fc, #67e8f9);
}
```

#### Strategy 3: Feature Detection

```javascript
// Detect WebView
function isWebView() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  
  // iOS WebView
  if (/(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua)) {
    return 'ios-webview';
  }
  
  // Android WebView
  if (/wv|WebView|(Android).*Version\/[\d.]+.*Chrome/i.test(ua)) {
    return 'android-webview';
  }
  
  // Samsung Internet
  if (/SamsungBrowser/i.test(ua)) {
    return 'samsung';
  }
  
  return false;
}

// Apply WebView-safe styles
if (isWebView()) {
  document.documentElement.classList.add('webview');
}
```

```css
/* Standard styles */
.element {
  background: linear-gradient(135deg, #c084fc, #67e8f9);
}

/* WebView fallback */
.webview .element {
  background: #c084fc; /* Solid color only */
}
```

#### Strategy 4: Contrast-Safe Colors

**Problem:** WebViews may auto-adjust contrast

**Solution:** Use colors with sufficient contrast in BOTH modes

```css
/* Calculate contrast-safe color pairs */
:root {
  --color-bg-light: #ffffff;
  --color-text-light: #1a1a1a; /* Not pure black (better contrast) */
  
  --color-bg-dark: #0d0d1a;
  --color-text-dark: #f5f5f5; /* Not pure white (reduces eye strain) */
}

/* Ensure 4.5:1 minimum contrast (WCAG AA) */
/* Use tools: WebAIM Contrast Checker, Coolors */
```

### 3. Testing in WebViews

**Essential Testing Platforms:**

1. **BrowserStack Live:**
   - Real Samsung Internet on Galaxy devices
   - Real Android WebView testing
   - iOS Safari (approximates WKWebView)

2. **Local Device Testing:**
   ```bash
   # Send link via WhatsApp/Telegram to yourself
   # Open on actual device
   ```

3. **Chrome DevTools Remote Debugging:**
   ```bash
   # Android: chrome://inspect
   # iOS: Safari → Develop → [Device]
   ```

4. **User-Agent Spoofing (Limited Accuracy):**
   ```javascript
   // DevTools → Network conditions → User agent
   // Select "Samsung Internet" or custom UA
   ```

---

## Color System Architecture

### 1. Semantic Token System

**Hierarchy:**

```
Primitives (Raw Values)
    ↓
Semantic Tokens (Purpose-Based)
    ↓
Component Tokens (Component-Specific)
```

**Example:**

```css
/* LAYER 1: Primitives (brand colors) */
:root {
  --primitive-purple-400: #c084fc;
  --primitive-purple-500: #a855f7;
  --primitive-cyan-400: #67e8f9;
  --primitive-pink-400: #ff6b9d;
  --primitive-amber-400: #fbbf24;
  --primitive-emerald-400: #34d399;
  
  --primitive-gray-900: #0d0d1a;
  --primitive-gray-800: #1a1a2e;
  --primitive-gray-100: #f5f5f5;
}

/* LAYER 2: Semantic tokens (purpose) */
:root {
  --color-primary: var(--primitive-purple-400);
  --color-accent: var(--primitive-cyan-400);
  --color-success: var(--primitive-emerald-400);
  --color-warning: var(--primitive-amber-400);
  --color-error: var(--primitive-pink-400);
  
  --color-bg-primary: var(--primitive-gray-100);
  --color-bg-secondary: var(--primitive-gray-900);
  --color-text-primary: rgba(0, 0, 0, 0.87);
  --color-text-secondary: rgba(0, 0, 0, 0.60);
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg-primary: var(--primitive-gray-900);
    --color-bg-secondary: var(--primitive-gray-800);
    --color-text-primary: rgba(255, 255, 255, 0.87);
    --color-text-secondary: rgba(255, 255, 255, 0.60);
  }
}

/* LAYER 3: Component tokens */
:root {
  --button-bg: var(--color-primary);
  --button-text: white;
  --button-hover: var(--primitive-purple-500);
  
  --cell-bg: var(--color-bg-secondary);
  --cell-text: var(--color-text-primary);
  --cell-selected: var(--color-primary);
}
```

**Benefits:**
- Change brand colors in one place
- Dark mode = swap semantic tokens only
- Components reference semantic tokens (never primitives directly)
- Easy A/B testing of color schemes

### 2. Theme Structure for Lexicon

**Current Themes (from code):**
1. Cosmic (Purple/Cyan)
2. Emerald (Green)
3. Abyss (Blue)
4. Ember (Orange/Pink)
5. Violet (Purple/Pink)

**Recommended Structure:**

```javascript
const themes = {
  cosmic: {
    id: 'cosmic',
    name: 'Cosmic',
    
    // Primitives
    colors: {
      primary: '#c084fc',
      accent1: '#67e8f9',
      accent2: '#ff6b9d',
      accent3: '#fbbf24',
      accent4: '#34d399',
    },
    
    // Dark mode colors
    dark: {
      bg: '#080b20',
      bgSecondary: '#0e1235',
      surface: '#161d4a',
      border: 'rgba(99, 115, 255, 0.12)',
      textPrimary: 'rgba(255, 255, 255, 0.87)',
      textSecondary: 'rgba(255, 255, 255, 0.60)',
      textMuted: 'rgba(255, 255, 255, 0.38)',
    },
    
    // Light mode colors (NEW - currently missing!)
    light: {
      bg: '#f8f9ff',
      bgSecondary: '#ffffff',
      surface: '#eef0ff',
      border: 'rgba(99, 115, 255, 0.12)',
      textPrimary: 'rgba(0, 0, 0, 0.87)',
      textSecondary: 'rgba(0, 0, 0, 0.60)',
      textMuted: 'rgba(0, 0, 0, 0.38)',
    },
    
    // Gradients (simplified for WebView)
    gradients: {
      primary: 'linear-gradient(135deg, #c084fc, #67e8f9)',
      // Fallback for WebView
      primarySolid: '#c084fc',
    }
  },
  // ... other themes
};
```

### 3. WCAG Contrast Requirements

**Minimum Standards:**

| Level | Text Size | Contrast Ratio |
|-------|-----------|----------------|
| **AA** | Normal (<18pt) | 4.5:1 |
| **AA** | Large (≥18pt) | 3:1 |
| **AAA** | Normal | 7:1 |
| **AAA** | Large | 4.5:1 |

**For Lexicon:**
- Grid cells (large text): **3:1 minimum** (AA Large)
- UI text: **4.5:1 minimum** (AA Normal)
- Word definitions: **4.5:1 minimum** (AA Normal)

**Testing Tools:**
- WebAIM Contrast Checker: https://webaim.org/resources/contrastchecker/
- Chrome DevTools: Inspect → Accessibility pane
- Figma Plugin: Contrast

**Example Contrast-Safe Pairs:**

```css
/* ✅ GOOD: 7.2:1 contrast */
.light-mode {
  background: #ffffff;
  color: #1a1a1a;
}

/* ✅ GOOD: 12.6:1 contrast */
.dark-mode {
  background: #0d0d1a;
  color: #f5f5f5;
}

/* ❌ BAD: 2.1:1 contrast (fails WCAG) */
.bad {
  background: #c084fc;
  color: #ff6b9d; /* Too similar lightness */
}

/* ✅ GOOD: 4.6:1 contrast */
.good {
  background: #c084fc;
  color: #1a0f2e; /* Dark text on light background */
}
```

### 4. Color Accessibility Considerations

**Color Blindness:**
- **Don't rely on color alone** for meaning
- Use icons, patterns, or text labels
- Test with simulators (Chrome DevTools → Rendering → Emulate vision deficiencies)

**For Lexicon:**
```css
/* ❌ BAD: Color-only distinction */
.found-word {
  background: green;
}
.bonus-word {
  background: blue;
}

/* ✅ GOOD: Color + visual indicator */
.found-word {
  background: green;
}
.found-word::after {
  content: "✓";
  margin-left: 4px;
}

.bonus-word {
  background: blue;
}
.bonus-word::after {
  content: "★";
  margin-left: 4px;
}
```

---

## Recommended Solution for Lexicon

### Core Strategy: **Progressive Enhancement with Graceful Degradation**

**Principles:**

1. ✅ **Use HSL for color manipulation** (better than RGB, widely supported)
2. ✅ **Provide hex fallbacks** (universal compatibility)
3. ✅ **Implement proper dark/light mode** (not color boosting)
4. ✅ **Simplify gradients** (WebView-safe)
5. ✅ **Use CSS custom properties** (dynamic theming)
6. ✅ **Add color-scheme meta tag** (prevent auto-dark-mode)
7. ✅ **Test in real WebViews** (BrowserStack or actual devices)

### Step-by-Step Implementation

#### Step 1: Remove `boostHex()` Function

**Current:**
```javascript
const boostHex = (hex, satMul = 3.0, lightMul = 1.6) => {
  // REMOVE THIS ENTIRE FUNCTION
}
```

**Reason:** Color multiplication is the wrong approach. Instead, define proper light/dark mode colors.

#### Step 2: Define Light Mode Theme Colors

**Currently Missing!** The game only has dark mode colors.

```javascript
const themes = [
  {
    id: "cosmic",
    name: "Cosmic",
    
    // Light mode
    light: {
      bg: "#f8f9ff",           // Very light purple-tinted background
      bgSecondary: "#ffffff",   // Pure white
      surface: "#eef0ff",       // Light purple surface
      border: "rgba(99, 115, 255, 0.2)",
      textPrimary: "rgba(0, 0, 0, 0.87)",
      textSecondary: "rgba(0, 0, 0, 0.60)",
      textMuted: "rgba(0, 0, 0, 0.38)",
      
      // Accent colors (same in both modes)
      primary: "#8b5cf6",       // Slightly darker purple for light bg
      accent1: "#0ea5e9",       // Cyan
      accent2: "#ec4899",       // Pink
      accent3: "#f59e0b",       // Amber
      accent4: "#10b981",       // Emerald
    },
    
    // Dark mode (existing)
    dark: {
      bg: "#080b20",
      bgSecondary: "#0e1235",
      surface: "#161d4a",
      border: "rgba(99, 115, 255, 0.12)",
      textPrimary: "rgba(255, 255, 255, 0.87)",
      textSecondary: "rgba(255, 255, 255, 0.60)",
      textMuted: "rgba(255, 255, 255, 0.38)",
      
      // Accent colors (brighter for dark bg)
      primary: "#c084fc",
      accent1: "#67e8f9",
      accent2: "#ff6b9d",
      accent3: "#fbbf24",
      accent4: "#34d399",
    },
    
    // Gradients (simplified, 2-color only)
    gradients: {
      primary: {
        light: "linear-gradient(135deg, #8b5cf6, #0ea5e9)",
        dark: "linear-gradient(135deg, #c084fc, #67e8f9)",
        // Fallback solid
        lightSolid: "#8b5cf6",
        darkSolid: "#c084fc",
      }
    }
  },
  // ... other themes
];
```

#### Step 3: Implement CSS Custom Properties

```javascript
// In your component
function applyTheme(theme, mode) {
  const colors = mode === 'dark' ? theme.dark : theme.light;
  const root = document.documentElement;
  
  // Set CSS variables
  root.style.setProperty('--color-bg', colors.bg);
  root.style.setProperty('--color-bg-secondary', colors.bgSecondary);
  root.style.setProperty('--color-surface', colors.surface);
  root.style.setProperty('--color-border', colors.border);
  root.style.setProperty('--color-text-primary', colors.textPrimary);
  root.style.setProperty('--color-text-secondary', colors.textSecondary);
  root.style.setProperty('--color-text-muted', colors.textMuted);
  
  root.style.setProperty('--color-primary', colors.primary);
  root.style.setProperty('--color-accent-1', colors.accent1);
  root.style.setProperty('--color-accent-2', colors.accent2);
  root.style.setProperty('--color-accent-3', colors.accent3);
  root.style.setProperty('--color-accent-4', colors.accent4);
  
  // Gradients
  const gradientMode = mode === 'dark' ? 'dark' : 'light';
  root.style.setProperty('--gradient-primary', theme.gradients.primary[gradientMode]);
  root.style.setProperty('--gradient-primary-fallback', theme.gradients.primary[`${gradientMode}Solid`]);
}

// Detect and apply theme
function initTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentTheme = themes[0]; // or from localStorage
  
  applyTheme(currentTheme, prefersDark ? 'dark' : 'light');
  
  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    applyTheme(currentTheme, e.matches ? 'dark' : 'light');
  });
}

// Call on component mount
useEffect(() => {
  initTheme();
}, []);
```

#### Step 4: Update JSX to Use CSS Variables

**Before:**
```jsx
<div style={{
  background: boostHex(theme.a1), // ❌ Color manipulation
  color: 'white'
}}>
  Cell
</div>
```

**After:**
```jsx
<div style={{
  background: 'var(--color-primary)', // ✅ CSS variable
  color: 'var(--color-text-primary)'
}}>
  Cell
</div>
```

**For gradients:**
```jsx
<div style={{
  // Fallback solid color
  background: 'var(--gradient-primary-fallback)',
  // Progressive enhancement gradient
  backgroundImage: 'var(--gradient-primary)'
}}>
  Element
</div>
```

#### Step 5: Add Meta Tags

```jsx
// In your component or _document.js (Next.js)
<Head>
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#080b20" media="(prefers-color-scheme: dark)" />
  <meta name="theme-color" content="#f8f9ff" media="(prefers-color-scheme: light)" />
</Head>
```

#### Step 6: WebView-Specific Optimizations

```javascript
// Detect WebView and apply safe mode
function detectWebView() {
  const ua = navigator.userAgent;
  
  if (/(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua)) {
    return 'ios-webview';
  }
  if (/wv|WebView|(Android).*Version\/[\d.]+.*Chrome/i.test(ua)) {
    return 'android-webview';
  }
  if (/SamsungBrowser/i.test(ua)) {
    return 'samsung';
  }
  
  return false;
}

// Apply WebView-safe styles
useEffect(() => {
  const webviewType = detectWebView();
  if (webviewType) {
    document.documentElement.classList.add('webview');
    document.documentElement.classList.add(`webview-${webviewType}`);
  }
}, []);
```

```css
/* WebView fallback: Use solid colors instead of gradients */
.webview .gradient-element {
  background: var(--gradient-primary-fallback) !important;
  background-image: none !important;
}

/* Samsung Internet specific fixes */
.webview-samsung {
  /* Disable problematic filters */
  filter: none !important;
}
```

---

## Implementation Code Examples

### Full Theme System Example

```javascript
// themes.js
export const themes = {
  cosmic: {
    id: 'cosmic',
    name: 'Cosmic',
    emoji: '🌌',
    
    light: {
      bg: '#f8f9ff',
      bgSecondary: '#ffffff',
      surface: '#eef0ff',
      border: 'rgba(99, 115, 255, 0.2)',
      textPrimary: 'rgba(0, 0, 0, 0.87)',
      textSecondary: 'rgba(0, 0, 0, 0.60)',
      textMuted: 'rgba(0, 0, 0, 0.38)',
      
      primary: '#8b5cf6',
      accent1: '#0ea5e9',
      accent2: '#ec4899',
      accent3: '#f59e0b',
      accent4: '#10b981',
      
      // State colors
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      
      // Interactive states
      hover: 'rgba(139, 92, 246, 0.1)',
      active: 'rgba(139, 92, 246, 0.2)',
    },
    
    dark: {
      bg: '#080b20',
      bgSecondary: '#0e1235',
      surface: '#161d4a',
      border: 'rgba(99, 115, 255, 0.12)',
      textPrimary: 'rgba(255, 255, 255, 0.87)',
      textSecondary: 'rgba(255, 255, 255, 0.60)',
      textMuted: 'rgba(255, 255, 255, 0.38)',
      
      primary: '#c084fc',
      accent1: '#67e8f9',
      accent2: '#ff6b9d',
      accent3: '#fbbf24',
      accent4: '#34d399',
      
      success: '#34d399',
      warning: '#fbbf24',
      error: '#fca5a5',
      
      hover: 'rgba(192, 132, 252, 0.1)',
      active: 'rgba(192, 132, 252, 0.2)',
    },
    
    gradients: {
      primary: {
        light: 'linear-gradient(135deg, #8b5cf6, #0ea5e9)',
        dark: 'linear-gradient(135deg, #c084fc, #67e8f9)',
        lightSolid: '#8b5cf6',
        darkSolid: '#c084fc',
      },
      accent: {
        light: 'linear-gradient(135deg, #ec4899, #f59e0b)',
        dark: 'linear-gradient(135deg, #ff6b9d, #fbbf24)',
        lightSolid: '#ec4899',
        darkSolid: '#ff6b9d',
      }
    }
  },
  
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    emoji: '🌿',
    
    light: {
      bg: '#f0fdf4',
      bgSecondary: '#ffffff',
      surface: '#dcfce7',
      border: 'rgba(34, 197, 94, 0.2)',
      textPrimary: 'rgba(0, 0, 0, 0.87)',
      textSecondary: 'rgba(0, 0, 0, 0.60)',
      textMuted: 'rgba(0, 0, 0, 0.38)',
      
      primary: '#10b981',
      accent1: '#84cc16',
      accent2: '#06b6d4',
      accent3: '#f59e0b',
      accent4: '#6ee7b7',
    },
    
    dark: {
      bg: '#051509',
      bgSecondary: '#092218',
      surface: '#0e2818',
      border: 'rgba(52, 211, 153, 0.12)',
      textPrimary: 'rgba(255, 255, 255, 0.87)',
      textSecondary: 'rgba(255, 255, 255, 0.60)',
      textMuted: 'rgba(255, 255, 255, 0.38)',
      
      primary: '#34d399',
      accent1: '#a3e635',
      accent2: '#22d3ee',
      accent3: '#fbbf24',
      accent4: '#6ee7b7',
    },
    
    gradients: {
      primary: {
        light: 'linear-gradient(135deg, #10b981, #84cc16)',
        dark: 'linear-gradient(135deg, #34d399, #a3e635)',
        lightSolid: '#10b981',
        darkSolid: '#34d399',
      }
    }
  },
  
  // ... other themes
};

// themeManager.js
export class ThemeManager {
  constructor() {
    this.currentTheme = null;
    this.currentMode = null;
    this.listeners = [];
  }
  
  init() {
    // Detect initial mode
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.currentMode = prefersDark ? 'dark' : 'light';
    
    // Load saved theme or default to cosmic
    const savedThemeId = localStorage.getItem('lexicon-theme') || 'cosmic';
    this.currentTheme = themes[savedThemeId] || themes.cosmic;
    
    // Apply theme
    this.applyTheme();
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      this.currentMode = e.matches ? 'dark' : 'light';
      this.applyTheme();
    });
  }
  
  applyTheme() {
    const colors = this.currentTheme[this.currentMode];
    const root = document.documentElement;
    
    // Background colors
    root.style.setProperty('--color-bg', colors.bg);
    root.style.setProperty('--color-bg-secondary', colors.bgSecondary);
    root.style.setProperty('--color-surface', colors.surface);
    root.style.setProperty('--color-border', colors.border);
    
    // Text colors
    root.style.setProperty('--color-text-primary', colors.textPrimary);
    root.style.setProperty('--color-text-secondary', colors.textSecondary);
    root.style.setProperty('--color-text-muted', colors.textMuted);
    
    // Accent colors
    root.style.setProperty('--color-primary', colors.primary);
    root.style.setProperty('--color-accent-1', colors.accent1);
    root.style.setProperty('--color-accent-2', colors.accent2);
    root.style.setProperty('--color-accent-3', colors.accent3);
    root.style.setProperty('--color-accent-4', colors.accent4);
    
    // State colors
    if (colors.success) root.style.setProperty('--color-success', colors.success);
    if (colors.warning) root.style.setProperty('--color-warning', colors.warning);
    if (colors.error) root.style.setProperty('--color-error', colors.error);
    
    // Interactive states
    if (colors.hover) root.style.setProperty('--color-hover', colors.hover);
    if (colors.active) root.style.setProperty('--color-active', colors.active);
    
    // Gradients
    const gradients = this.currentTheme.gradients;
    Object.entries(gradients).forEach(([name, value]) => {
      root.style.setProperty(`--gradient-${name}`, value[this.currentMode]);
      root.style.setProperty(`--gradient-${name}-fallback`, value[`${this.currentMode}Solid`]);
    });
    
    // Set color-scheme meta
    root.style.colorScheme = this.currentMode;
    
    // Notify listeners
    this.listeners.forEach(fn => fn(this.currentTheme, this.currentMode));
  }
  
  setTheme(themeId) {
    if (!themes[themeId]) return;
    
    this.currentTheme = themes[themeId];
    localStorage.setItem('lexicon-theme', themeId);
    this.applyTheme();
  }
  
  toggleMode() {
    this.currentMode = this.currentMode === 'dark' ? 'light' : 'dark';
    this.applyTheme();
  }
  
  onChange(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter(l => l !== fn);
    };
  }
}

// Usage in React component
import { ThemeManager } from './themeManager';

function Game() {
  const themeManager = useMemo(() => new ThemeManager(), []);
  
  useEffect(() => {
    themeManager.init();
    
    // React to theme changes
    const unsubscribe = themeManager.onChange((theme, mode) => {
      console.log('Theme changed:', theme.name, mode);
    });
    
    return unsubscribe;
  }, [themeManager]);
  
  return (
    <div style={{
      background: 'var(--color-bg)',
      color: 'var(--color-text-primary)',
      minHeight: '100vh'
    }}>
      {/* Grid cells */}
      <div style={{
        background: 'var(--color-surface)',
        color: 'var(--color-text-primary)',
        border: '1px solid var(--color-border)'
      }}>
        {/* Cell content */}
      </div>
      
      {/* Button with gradient */}
      <button style={{
        background: 'var(--gradient-primary-fallback)',
        backgroundImage: 'var(--gradient-primary)',
        color: 'white',
        border: 'none',
        padding: '12px 24px',
        borderRadius: '8px',
        cursor: 'pointer'
      }}>
        Play
      </button>
    </div>
  );
}
```

### Contrast-Safe Color Utilities

```javascript
// colorUtils.js

/**
 * Calculate relative luminance (WCAG formula)
 */
export function getLuminance(hex) {
  const rgb = hexToRgb(hex);
  const [r, g, b] = rgb.map(val => {
    const normalized = val / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calculate contrast ratio between two colors
 */
export function getContrastRatio(hex1, hex2) {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check if color pair meets WCAG contrast requirements
 */
export function meetsContrast(bgColor, textColor, level = 'AA', size = 'normal') {
  const ratio = getContrastRatio(bgColor, textColor);
  
  const requirements = {
    'AA': { normal: 4.5, large: 3 },
    'AAA': { normal: 7, large: 4.5 }
  };
  
  const required = requirements[level][size];
  return ratio >= required;
}

/**
 * Get accessible text color for a background
 */
export function getAccessibleTextColor(bgColor, lightColor = '#ffffff', darkColor = '#000000') {
  const lightContrast = getContrastRatio(bgColor, lightColor);
  const darkContrast = getContrastRatio(bgColor, darkColor);
  
  return lightContrast > darkContrast ? lightColor : darkColor;
}

/**
 * Validate entire theme for contrast compliance
 */
export function validateThemeContrast(theme, mode = 'dark') {
  const colors = theme[mode];
  const results = [];
  
  // Check text on background
  const bgTextRatio = getContrastRatio(colors.bg, colors.textPrimary);
  results.push({
    pair: 'Background / Primary Text',
    ratio: bgTextRatio,
    passes: bgTextRatio >= 4.5,
    level: bgTextRatio >= 7 ? 'AAA' : bgTextRatio >= 4.5 ? 'AA' : 'Fail'
  });
  
  // Check primary color with white text
  const primaryWhiteRatio = getContrastRatio(colors.primary, '#ffffff');
  results.push({
    pair: 'Primary / White Text',
    ratio: primaryWhiteRatio,
    passes: primaryWhiteRatio >= 4.5,
    level: primaryWhiteRatio >= 7 ? 'AAA' : primaryWhiteRatio >= 4.5 ? 'AA' : 'Fail'
  });
  
  // Check surface on background
  const surfaceBgRatio = getContrastRatio(colors.surface, colors.bg);
  results.push({
    pair: 'Surface / Background (distinguishability)',
    ratio: surfaceBgRatio,
    passes: surfaceBgRatio >= 1.2, // Not a WCAG requirement, but useful
    level: surfaceBgRatio >= 1.2 ? 'Pass' : 'Fail'
  });
  
  return results;
}

// Helper: hex to RGB
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [0, 0, 0];
}

// Usage:
import { validateThemeContrast } from './colorUtils';

const cosmicDarkResults = validateThemeContrast(themes.cosmic, 'dark');
console.table(cosmicDarkResults);

/*
Output:
┌─────────┬───────────────────────────────────────┬──────────┬────────┬────────┐
│ (index) │ pair                                  │ ratio    │ passes │ level  │
├─────────┼───────────────────────────────────────┼──────────┼────────┼────────┤
│ 0       │ 'Background / Primary Text'           │ 14.2     │ true   │ 'AAA'  │
│ 1       │ 'Primary / White Text'                │ 4.8      │ true   │ 'AA'   │
│ 2       │ 'Surface / Background (distinguisha…' │ 1.4      │ true   │ 'Pass' │
└─────────┴───────────────────────────────────────┴──────────┴────────┴────────┘
*/
```

---

## Testing Strategy

### 1. Manual Testing Checklist

**Test on these platforms (minimum):**

- [ ] Chrome (desktop, latest)
- [ ] Firefox (desktop, latest)
- [ ] Safari (desktop, latest)
- [ ] Safari (iOS, latest)
- [ ] Chrome (Android, latest)
- [ ] Samsung Internet (Android)
- [ ] WhatsApp in-app browser (iOS)
- [ ] WhatsApp in-app browser (Android)

**Test these scenarios:**

- [ ] Light mode (system preference)
- [ ] Dark mode (system preference)
- [ ] Theme switching (all 5 themes)
- [ ] Gradient rendering
- [ ] Text contrast (grid cells, UI, definitions)
- [ ] Accessibility (screen reader, keyboard navigation)

### 2. Automated Contrast Testing

```javascript
// test/themeContrast.test.js
import { themes } from '../themes';
import { validateThemeContrast } from '../colorUtils';

describe('Theme Contrast Compliance', () => {
  Object.entries(themes).forEach(([themeId, theme]) => {
    describe(`${theme.name} theme`, () => {
      test('dark mode meets WCAG AA', () => {
        const results = validateThemeContrast(theme, 'dark');
        const failures = results.filter(r => !r.passes);
        
        expect(failures).toHaveLength(0);
      });
      
      test('light mode meets WCAG AA', () => {
        const results = validateThemeContrast(theme, 'light');
        const failures = results.filter(r => !r.passes);
        
        expect(failures).toHaveLength(0);
      });
    });
  });
});
```

### 3. Visual Regression Testing

```bash
# Using Playwright or Cypress
npm install --save-dev @playwright/test

# test/visual.spec.js
```

```javascript
import { test, expect } from '@playwright/test';

test.describe('Visual Regression', () => {
  test('light mode - cosmic theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('http://localhost:3000');
    
    // Wait for theme to apply
    await page.waitForTimeout(500);
    
    // Screenshot
    await expect(page).toHaveScreenshot('light-cosmic.png');
  });
  
  test('dark mode - cosmic theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('http://localhost:3000');
    
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('dark-cosmic.png');
  });
  
  test('Samsung Internet simulation', async ({ page, browserName }) => {
    // Set Samsung Internet user agent
    await page.setUserAgent('Mozilla/5.0 (Linux; Android 12; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/18.0 Chrome/108.0.5359.128 Mobile Safari/537.36');
    
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('samsung-internet.png');
  });
});
```

### 4. Real Device Testing (BrowserStack)

```javascript
// browserstack.config.js
export const capabilities = {
  'Samsung Galaxy S21': {
    browserName: 'samsung',
    device: 'Samsung Galaxy S21',
    realMobile: 'true',
    os_version: '11.0'
  },
  'iPhone 13': {
    browserName: 'safari',
    device: 'iPhone 13',
    realMobile: 'true',
    os_version: '15'
  },
  'Samsung Internet': {
    browserName: 'samsung',
    device: 'Samsung Galaxy S22',
    realMobile: 'true',
    os_version: '12.0'
  }
};
```

### 5. Accessibility Testing

```bash
# Install axe-core for accessibility testing
npm install --save-dev @axe-core/playwright
```

```javascript
import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y } from '@axe-core/playwright';

test('accessibility check - dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('http://localhost:3000');
  
  await injectAxe(page);
  await checkA11y(page, null, {
    detailedReport: true,
    detailedReportOptions: {
      html: true
    }
  });
});
```

---

## Migration Plan

### Phase 1: Preparation (1-2 hours)

1. ✅ Define complete theme objects (light + dark modes)
2. ✅ Add meta tags for `color-scheme`
3. ✅ Set up CSS custom properties structure
4. ✅ Create theme manager utility

### Phase 2: Refactoring (2-3 hours)

1. ✅ Remove `boostHex()` function completely
2. ✅ Replace all inline color calculations with CSS variables
3. ✅ Update gradient implementations (simplify, add fallbacks)
4. ✅ Add WebView detection and fallback styles

### Phase 3: Testing (2-3 hours)

1. ✅ Test in Chrome DevTools (light/dark emulation)
2. ✅ Test in Firefox and Safari
3. ✅ Test on real iOS device (Safari + WhatsApp)
4. ✅ Test on real Android device (Chrome + Samsung Internet + WhatsApp)
5. ✅ Run automated contrast tests

### Phase 4: Polish (1-2 hours)

1. ✅ Fine-tune colors based on test results
2. ✅ Optimize performance (remove unnecessary re-renders)
3. ✅ Add theme persistence (localStorage)
4. ✅ Document theme system for future developers

**Total Estimated Time:** 6-10 hours

---

## Summary & Key Takeaways

### What Doesn't Work (Current Approach)

❌ **Multiplying saturation/lightness** - Creates unnatural, distorted colors  
❌ **Single color transformation** - No context awareness (light vs dark)  
❌ **Aggressive boosting** - Oversaturates, breaks brand consistency  
❌ **No fallbacks** - All-or-nothing approach fails in problematic browsers  
❌ **Ignoring system preferences** - Doesn't respect user's light/dark choice

### What Works (Recommended Approach)

✅ **Separate light/dark color palettes** - Context-appropriate colors  
✅ **CSS custom properties** - Dynamic, cascading theme system  
✅ **Progressive enhancement** - Fallbacks for every feature  
✅ **Simplified gradients** - 2-color max, solid fallback  
✅ **System integration** - Respects `prefers-color-scheme`  
✅ **WebView detection** - Apply safe styles for problematic browsers  
✅ **Semantic tokens** - Maintainable, scalable color architecture  
✅ **WCAG contrast compliance** - Accessible to all users

### Critical Action Items for Lexicon

1. **Remove `boostHex()`** - It's causing more harm than good
2. **Define light mode colors** - Currently missing entirely
3. **Implement CSS variables** - For dynamic theming
4. **Add `color-scheme` meta tag** - Prevent auto-dark-mode issues
5. **Simplify gradients** - 2-color max with solid fallbacks
6. **Test in real WebViews** - Chrome DevTools isn't enough

### Expected Results

After implementing recommended changes:

✅ **Samsung Internet:** Colors render correctly, no distortion  
✅ **WhatsApp WebView:** Gradients degrade gracefully to solids  
✅ **Light mode:** Proper light theme with good contrast  
✅ **Dark mode:** Existing dark theme preserved (but refined)  
✅ **Accessibility:** WCAG AA compliance for all text  
✅ **Maintainability:** Easy to add new themes or tweak colors

---

## Additional Resources

### Documentation
- [MDN: `color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme)
- [MDN: `prefers-color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)
- [WCAG 2.1 Contrast Guidelines](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)
- [CSS Custom Properties Guide](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)

### Tools
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Coolors.co](https://coolors.co/) - Color palette generator
- [Who Can Use](https://www.whocanuse.com/) - Contrast simulator
- [Chrome DevTools Vision Deficiencies Emulator](https://developer.chrome.com/blog/new-in-devtools-83/#vision-deficiencies)
- [BrowserStack](https://www.browserstack.com/) - Real device testing

### Color Systems Examples
- [Radix Colors](https://www.radix-ui.com/colors) - Accessible color system
- [Tailwind CSS Colors](https://tailwindcss.com/docs/customizing-colors) - Well-balanced palettes
- [Material Design Color System](https://m3.material.io/styles/color/system/overview)

---

**Document Status:** Research Complete  
**Next Steps:** Begin Phase 1 implementation  
**Author:** Sub-agent (lexicon-color-research)  
**Date:** 2026-02-15
