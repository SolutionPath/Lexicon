# Phase 3 Full Refactor Plan

## Color Mapping Strategy

### Current Legacy System (boostHex + hexToRgba)
- Theme object: `T.bg`, `T.bg2`, `T.a1`, `T.a2`, `T.a3`, `T.a4`, `T.a5`, `T.gl`, `T.bd`, `T.cl`
- Functions: `boostHex()`, `hexToRgba()`, `wa()` (wrapper for boostHex)
- Gradients: `linear-gradient(135deg, ${wa(T.a1)}, ${wa(T.a2)})`

### New CSS Variable System
- Semantic tokens: `--color-primary`, `--color-secondary`, etc.
- Surface: `--surface-app`, `--surface-primary`, `--surface-secondary`
- Text: `--text-primary`, `--text-secondary`, `--text-tertiary`
- Borders: `--border-default`, `--border-strong`
- Gradients: `--gradient-primary`

## Component-by-Component Mapping

### 1. **Grid Cells** (65+ cells, highest priority)
**Current:**
```javascript
background: T.bg2 + "dd"
border: "1px solid " + T.bd
color: CLR.text
// Selected:
background: "linear-gradient(135deg," + wa(T.a1) + "55," + wa(T.a3) + "45)"
boxShadow: "0 0 22px " + T.gl
```

**New CSS:**
```javascript
background: cssVar('surface-primary')
border: "1px solid " + cssVar('border-default')
color: cssVar('text-primary')
// Selected:
background: cssVar('color-primary')
boxShadow: "0 0 22px " + cssVar('glow-color')
```

### 2. **Buttons** (10+ buttons)
**Current:**
```javascript
background: T.bg2 + "cc"
border: "1px solid " + T.bd
color: CLR.textSoft
// Primary:
background: "linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a2) + ")"
```

**New CSS:**
```javascript
background: cssVar('button-secondary-bg')
border: "1px solid " + cssVar('button-secondary-border')
color: cssVar('button-secondary-text')
// Primary:
background: cssVar('gradient-primary')
backgroundImage: cssVar('gradient-primary')
```

### 3. **Chips/Badges** (word chips, score badges)
**Current:**
```javascript
background: f ? T.a5 + "18" : T.bg2 + "cc"
border: "1px solid " + (f ? T.a5 + "60" : T.bd)
color: f ? T.a5 : CLR.textSoft
```

**New CSS:**
```javascript
background: f ? cssVar('chip-bg-active') : cssVar('chip-bg')
border: "1px solid " + (f ? cssVar('color-success') : cssVar('chip-border'))
color: f ? cssVar('chip-text-active') : cssVar('chip-text')
```

### 4. **Progress Bars** (XP bar, completion bar)
**Current:**
```javascript
background: "linear-gradient(90deg," + wa(T.a1) + "," + wa(T.a2) + ")"
boxShadow: "0 0 6px " + wa(T.a1) + "35"
```

**New CSS:**
```javascript
background: cssVar('gradient-primary')
boxShadow: "0 0 6px " + cssVar('glow-color')
```

### 5. **Modal/Overlays**
**Current:**
```javascript
background: T.bg2
border: "1px solid " + T.bd
```

**New CSS:**
```javascript
background: cssVar('modal-bg')
border: "1px solid " + cssVar('modal-border')
```

### 6. **Toast/Alerts**
**Current:**
```javascript
color: T.a2
background: T.bg2 + "ee"
border: "1px solid " + T.bd
```

**New CSS:**
```javascript
color: cssVar('color-secondary')
background: cssVar('surface-primary')
border: "1px solid " + cssVar('border-default')
```

### 7. **Text Gradients** (LEXICON title)
**Current:**
```javascript
background: "linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a3) + "," + wa(T.a2) + ")"
```

**New CSS:**
```javascript
background: cssVar('gradient-primary')
backgroundClip: 'text'
WebkitBackgroundClip: 'text'
color: 'transparent'
```

## Critical Features to Preserve

1. **Simplified Rendering Mode**: Keep fallback for WebViews
2. **boostHex() Removal**: Only when USE_CSS_COLORS=true
3. **Opacity Values**: Convert hex opacity to CSS rgba or alpha channels
4. **Animations**: Preserve all animations, update colors to CSS vars
5. **Vibrancy**: Ensure sat ≥70%, lightness 50-60% (already in CSS themes)

## Implementation Strategy

### Full Refactor (Step 1)
- Convert ALL 65+ color locations
- Remove boostHex() when USE_CSS_COLORS=true
- Test/build locally

### Incremental Version (Step 2)
- Extract ONLY: Grid cells + buttons
- Keep rest with legacy colors
- Create `Game-incremental.jsx` or use feature flag

### Deployment (Step 3-4)
- Deploy incremental first (fast feedback)
- Deploy full after validation
