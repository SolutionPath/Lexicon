# Phase 3 Implementation Log

## Color Migration Strategy

### Legacy Theme Object (T/C) → CSS Variables

| Legacy | CSS Variable | Usage |
|--------|--------------|-------|
| `T.bg` / `C.bg` | `--surface-app` | App background |
| `T.bg2` / `C.bg2` | `--surface-primary` | Cards, panels |
| `T.cl` / `C.cl` | `--surface-secondary` | Grid cells |
| `T.bd` / `C.bd` | `--border-default` | Borders |
| `T.a1` | `--color-primary` | Primary accent (purple/main) |
| `T.a2` | `--color-secondary` | Secondary accent (cyan/blue) |
| `T.a3` | `--color-tertiary` | Tertiary accent (pink) |
| `T.a4` | `--color-warning` | Warning/bonus (amber) |
| `T.a5` | `--color-success` | Success/found (emerald) |
| `T.gl` | `--glow-color` | Glow effects |

### Text Colors (CLR → CSS)

| Legacy | CSS Variable |
|--------|--------------|
| `CLR.text` | `--text-primary` |
| `CLR.textSoft` | `--text-secondary` |
| `CLR.textMuted` | `--text-tertiary` |
| `CLR.textFaint` | `--text-disabled` |
| `CLR.textDim` | `--text-decorative` |

### Gradient Patterns

**Legacy:**
```javascript
"linear-gradient(135deg," + wa(T.a1) + "," + wa(T.a2) + ")"
```

**CSS Version:**
```javascript
cssVar('gradient-primary')
// Or with backgroundImage:
background: 'transparent',
backgroundImage: cssVar('gradient-primary')
```

### Opacity Handling

**Legacy:**
```javascript
T.bg2 + "dd"  // #0e1235dd
T.a1 + "40"   // #c084fc40
```

**CSS Version:**
```javascript
cssVar('surface-primary')  // Use alpha in CSS definition
// Or:
`color-mix(in srgb, ${cssVar('color-primary')} 25%, transparent)`
```

## Implementation Sections

### Section 1: Grid Cells (Lines ~860-970) ✅ HIGH PRIORITY

**Changes:**
- Cell background: `T.bg2 + "dd"` → `cssVar('cell-bg')`
- Cell border: `T.bd` → `cssVar('cell-border')`
- Cell text: `CLR.text` → `cssVar('cell-text')`
- Selected cell: gradient → `cssVar('color-primary')` with alpha
- Found cell: `T.a5` → `cssVar('color-success')`
- Hint cell: `T.a4` → `cssVar('color-warning')`
- Wave effect: gradient → `cssVar('gradient-primary')`
- Glow: `T.gl` → `cssVar('glow-color')`

### Section 2: Buttons (Lines ~1027, ~1041, ~1140, etc.) ✅ HIGH PRIORITY

**Button helpers:**
- `btn()` function: Update to use CSS vars
- `menuBtn()` function: Update to use CSS vars
- Primary buttons: gradient → `cssVar('gradient-primary')`
- Secondary buttons: `T.bg2 + "cc"` → `cssVar('button-secondary-bg')`
- Borders: `T.bd` → `cssVar('button-secondary-border')`

### Section 3: Chips/Badges (Lines ~985, ~1008)

**Word chips:**
- Active: `T.a5 + "18"` → `cssVar('chip-bg-active')` with alpha
- Inactive: `T.bg2 + "cc"` → `cssVar('chip-bg')`
- Text: `T.a5` / `CLR.textSoft` → CSS vars

**Status badges:**
- Background: `T.bg2 + "cc"` → `cssVar('chip-bg')`
- Border: `T.bd` → `cssVar('chip-border')`

### Section 4: Progress Bars (Lines ~1012, ~1021, ~1096)

**Completion bar:**
```javascript
// Legacy:
background: "linear-gradient(90deg," + wa(T.a1) + "," + wa(T.a2) + ")"

// New:
background: cssVar('gradient-primary')
```

**XP bar:**
```javascript
// Legacy:
background: "linear-gradient(90deg," + wa(T.a4) + "," + wa(T.a3) + ")"

// New:
background: `linear-gradient(90deg, ${cssVar('color-warning')}, ${cssVar('color-tertiary')})`
```

### Section 5: Modal/Overlays (Lines ~1045-1073, ~1345-1400)

**Modal:**
- Background: `T.bg2` → `cssVar('modal-bg')`
- Border: `T.bd` → `cssVar('modal-border')`
- Title gradient: CSS var
- Backdrop: `rgba(0,0,0,.75)` → `cssVar('overlay-backdrop')`

### Section 6: Toast/Alerts (Lines ~1330, ~961-962)

**Toast:**
- Text color: `T.a2` → `cssVar('color-secondary')`
- Background: `T.bg2 + "ee"` → `cssVar('surface-primary')` with alpha
- Border: `T.bd` → `cssVar('border-default')`

**Category banner:**
- Same pattern as toast

### Section 7: Overlays/Effects (Lines ~959-962)

**Glow overlay:**
```javascript
// Legacy:
background: "radial-gradient(ellipse at center," + T.a1 + safeHex(comboOp * 255) + "," + hexToRgba(T.a1, 0) + " 70%)"

// New:
background: `radial-gradient(ellipse at center, ${cssVar('color-primary')}, transparent 70%)`
opacity: comboOp
```

**Flash overlay:**
- Keep as-is (uses theme colors directly)

### Section 8: Definition Panel (Lines ~990-1008)

**Panel:**
- Background: `T.bg2 + "dd"` → `cssVar('surface-primary')`
- Border: `T.bd` → `cssVar('border-default')`
- Title: `T.a1` → `cssVar('color-primary')`
- Bonus: `T.a4` → `cssVar('color-warning')`

### Section 9: Text Gradients (Lines ~1087, ~1126, ~1164, ~1291)

**LEXICON title:**
```javascript
// Legacy:
className={useSimplifiedRendering ? "" : "grdtxt"}
background: useSimplifiedRendering ? wa(C.a1) : "linear-gradient(135deg," + wa(C.a1) + "," + wa(C.a3) + "," + wa(C.a2) + ")"
color: useSimplifiedRendering ? wa(C.a1) : undefined

// New (CSS mode):
className={useSimplifiedRendering ? "" : "grdtxt"}
background: cssVar('gradient-primary')
backgroundClip: 'text'
WebkitBackgroundClip: 'text'
color: useSimplifiedRendering ? cssVar('color-primary') : 'transparent'
```

### Section 10: Theme Switcher (Lines ~1131)

**Theme circles:**
```javascript
// Legacy:
background: "linear-gradient(135deg," + wa(t.a1) + "," + wa(t.a2) + ")"

// New: Keep legacy (needed to show theme preview)
// OR: Use data-theme attribute switching
```

### Section 11: Orbs Background (Lines ~1319-1327)

**Orbs:**
```javascript
// Legacy:
background: c (theme color from T.o array)

// New:
// Option 1: Keep legacy (decorative)
// Option 2: Use CSS custom properties for each orb
```

### Section 12: Confetti/Particles (Lines ~940-941, ~572, ~576)

**Particles:**
```javascript
// Legacy:
color: T.o[j % T.o.length]

// New: Keep legacy (animation colors, not critical)
// OR: Map to CSS var array
```

## Implementation Order

1. ✅ Grid cells (highest impact)
2. ✅ Buttons (highest impact)
3. Chips/badges
4. Progress bars
5. Modal/overlays
6. Toast/alerts
7. Definition panel
8. Text gradients
9. Misc effects

## Testing Checklist

- [ ] Grid cells render correctly
- [ ] Buttons render correctly
- [ ] Selection works
- [ ] Found words highlight
- [ ] Hints show properly
- [ ] Theme switching works
- [ ] Simplified rendering mode works
- [ ] Build succeeds
- [ ] No console errors
- [ ] Visual regression: zero difference on modern browsers
- [ ] Better rendering on Samsung Internet/WhatsApp

## Rollback Plan

If issues arise:
```bash
cp components/Game-backup-pre-phase3.jsx components/Game.jsx
```

Set `.env.local`:
```
NEXT_PUBLIC_USE_CSS_COLORS=false
```
