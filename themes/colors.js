/**
 * Lexicon Game - Theme Color System
 * 
 * This file defines theme metadata and provides utilities for working with
 * CSS custom properties-based theming.
 * 
 * ARCHITECTURE:
 * - Color values are defined in CSS files (cosmic.css, emerald.css, etc.)
 * - This JavaScript file only exports theme metadata and helper functions
 * - Actual color application happens via CSS custom properties
 * 
 * USAGE:
 * ```jsx
 * import { themes, setTheme } from './themes/colors';
 * 
 * // List available themes
 * themes.forEach(t => console.log(t.name));
 * 
 * // Switch theme
 * setTheme('emerald');
 * 
 * // Use in components via CSS variables
 * <div style={{ color: 'var(--color-primary)' }} />
 * ```
 */

// ══════════════════════════════════════════════════════════
// THEME METADATA
// ══════════════════════════════════════════════════════════

/**
 * Available themes for Lexicon
 * Each theme has corresponding CSS file in themes/ directory
 */
export const themes = [
  {
    id: 'cosmic',
    name: 'Cosmic',
    emoji: '🌌',
    description: 'Purple and cyan nebula',
    cssClass: 'cosmic',
    category: 'vibrant',
    // Preview colors (for theme picker UI)
    preview: {
      primary: '#c084fc',
      secondary: '#67e8f9',
      background: '#080b20',
    },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    emoji: '🌿',
    description: 'Green forest tones',
    cssClass: 'emerald',
    category: 'nature',
    preview: {
      primary: '#34d399',
      secondary: '#a3e635',
      background: '#051509',
    },
  },
  {
    id: 'abyss',
    name: 'Abyss',
    emoji: '🌊',
    description: 'Deep ocean blues',
    cssClass: 'abyss',
    category: 'cool',
    preview: {
      primary: '#38bdf8',
      secondary: '#818cf8',
      background: '#040c1a',
    },
  },
  {
    id: 'ember',
    name: 'Ember',
    emoji: '🔥',
    description: 'Warm fire and sunset',
    cssClass: 'ember',
    category: 'warm',
    preview: {
      primary: '#fb923c',
      secondary: '#f472b6',
      background: '#140706',
    },
  },
  {
    id: 'violet',
    name: 'Violet',
    emoji: '💜',
    description: 'Purple and gold magic',
    cssClass: 'violet',
    category: 'vibrant',
    preview: {
      primary: '#e879f9',
      secondary: '#facc15',
      background: '#0a0416',
    },
  },
];

/**
 * Default theme ID
 */
export const defaultTheme = 'cosmic';

/**
 * Storage key for persisting theme preference
 */
const STORAGE_KEY = 'lexicon-theme';

// ══════════════════════════════════════════════════════════
// THEME UTILITIES
// ══════════════════════════════════════════════════════════

/**
 * Get current active theme
 * @returns {string} Theme ID
 */
export function getCurrentTheme() {
  if (typeof document === 'undefined') return defaultTheme;
  return document.documentElement.getAttribute('data-theme') || defaultTheme;
}

/**
 * Set active theme
 * @param {string} themeId - Theme ID from themes array
 * @param {boolean} persist - Save to localStorage (default: true)
 */
export function setTheme(themeId, persist = true) {
  if (typeof document === 'undefined') return;
  
  // Validate theme ID
  const theme = themes.find(t => t.id === themeId);
  if (!theme) {
    console.warn(`Invalid theme ID: ${themeId}. Using default.`);
    themeId = defaultTheme;
  }
  
  // Apply theme
  document.documentElement.setAttribute('data-theme', themeId);
  
  // Persist preference
  if (persist && typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, themeId);
  }
  
  // Dispatch event for React components
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('themechange', { detail: { themeId } }));
  }
}

/**
 * Get saved theme preference from localStorage
 * @returns {string | null} Saved theme ID or null
 */
export function getSavedTheme() {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEY);
}

/**
 * Initialize theme on app load
 * Call this once in app root (layout.tsx or _app.js)
 */
export function initTheme() {
  const saved = getSavedTheme();
  if (saved) {
    setTheme(saved, false); // Don't re-save
  } else {
    setTheme(defaultTheme, true);
  }
}

// ══════════════════════════════════════════════════════════
// CSS VARIABLE UTILITIES
// ══════════════════════════════════════════════════════════

/**
 * Get computed value of CSS custom property
 * @param {string} varName - CSS variable name (with or without '--' prefix)
 * @returns {string} Resolved color value (e.g., '#c084fc' or 'rgba(255,255,255,.82)')
 * 
 * @example
 * getCSSVar('color-primary') // '#c084fc'
 * getCSSVar('--text-primary') // 'rgba(255,255,255,.82)'
 */
export function getCSSVar(varName) {
  if (typeof window === 'undefined') return '';
  
  // Normalize variable name (ensure it starts with --)
  const normalizedName = varName.startsWith('--') ? varName : `--${varName}`;
  
  return getComputedStyle(document.documentElement)
    .getPropertyValue(normalizedName)
    .trim();
}

/**
 * Set CSS custom property value
 * Useful for dynamic theming or runtime color adjustments
 * 
 * @param {string} varName - CSS variable name (with or without '--' prefix)
 * @param {string} value - Color value (hex, rgb, rgba, etc.)
 * 
 * @example
 * setCSSVar('color-primary', '#ff0000') // Override primary color
 */
export function setCSSVar(varName, value) {
  if (typeof document === 'undefined') return;
  
  const normalizedName = varName.startsWith('--') ? varName : `--${varName}`;
  document.documentElement.style.setProperty(normalizedName, value);
}

/**
 * Helper to generate CSS var() string for inline styles
 * @param {string} varName - CSS variable name (without '--' prefix)
 * @param {string} fallback - Optional fallback value
 * @returns {string} CSS var() expression
 * 
 * @example
 * cssVar('color-primary') // 'var(--color-primary)'
 * cssVar('color-primary', '#c084fc') // 'var(--color-primary, #c084fc)'
 */
export function cssVar(varName, fallback) {
  const normalizedName = varName.startsWith('--') ? varName.slice(2) : varName;
  if (fallback) {
    return `var(--${normalizedName}, ${fallback})`;
  }
  return `var(--${normalizedName})`;
}

// ══════════════════════════════════════════════════════════
// COLOR SCHEME (Light/Dark Mode)
// ══════════════════════════════════════════════════════════

/**
 * Get current color scheme preference
 * @returns {'light' | 'dark'} Current color scheme
 */
export function getColorScheme() {
  if (typeof window === 'undefined') return 'dark';
  
  const attr = document.documentElement.getAttribute('data-color-scheme');
  if (attr) return attr;
  
  // Fallback to system preference
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Set color scheme (light/dark mode)
 * @param {'light' | 'dark' | 'auto'} scheme - Color scheme or 'auto' for system preference
 * @param {boolean} persist - Save to localStorage (default: true)
 */
export function setColorScheme(scheme, persist = true) {
  if (typeof document === 'undefined') return;
  
  let resolvedScheme = scheme;
  
  if (scheme === 'auto') {
    resolvedScheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  
  document.documentElement.setAttribute('data-color-scheme', resolvedScheme);
  
  if (persist && typeof localStorage !== 'undefined') {
    localStorage.setItem('lexicon-color-scheme', scheme); // Store original choice (including 'auto')
  }
  
  // Dispatch event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('colorschemechange', { detail: { scheme: resolvedScheme } }));
  }
}

/**
 * Toggle between light and dark mode
 */
export function toggleColorScheme() {
  const current = getColorScheme();
  setColorScheme(current === 'dark' ? 'light' : 'dark');
}

// ══════════════════════════════════════════════════════════
// LEGACY COMPATIBILITY
// ══════════════════════════════════════════════════════════

/**
 * Get theme object in legacy format (for migration compatibility)
 * 
 * @deprecated Use CSS variables directly instead
 * @param {string} themeId - Theme ID
 * @returns {object} Theme object with color properties
 * 
 * This function is provided for backward compatibility during migration.
 * It reads CSS custom properties and returns them in the old theme object format.
 * 
 * MIGRATION PATH:
 * Old code:  style={{ color: T.a1 }}
 * New code:  style={{ color: 'var(--color-primary)' }}
 */
export function getLegacyTheme(themeId) {
  const theme = themes.find(t => t.id === themeId);
  if (!theme) {
    console.warn(`Theme not found: ${themeId}`);
    return {};
  }
  
  // Return object that reads from CSS variables
  return {
    name: theme.name,
    
    // Background colors
    get bg() { return getCSSVar('palette-bg-1') },
    get bg2() { return getCSSVar('palette-bg-2') },
    get cl() { return getCSSVar('palette-bg-3') },
    
    // Border
    get bd() { return getCSSVar('border-default') },
    
    // Accent colors
    get a1() { return getCSSVar('palette-accent-1') },
    get a2() { return getCSSVar('palette-accent-2') },
    get a3() { return getCSSVar('palette-accent-3') },
    get a4() { return getCSSVar('palette-accent-4') },
    get a5() { return getCSSVar('palette-accent-5') },
    
    // Glow
    get gl() { return getCSSVar('palette-glow') },
    
    // Gradient stops (array)
    get o() {
      return [
        getCSSVar('palette-accent-1'),
        getCSSVar('palette-accent-3'),
        getCSSVar('palette-accent-2'),
      ];
    },
  };
}

// ══════════════════════════════════════════════════════════
// SEMANTIC COLOR TOKENS
// ══════════════════════════════════════════════════════════

/**
 * Semantic color token names
 * Use these constants instead of hard-coding variable names
 * 
 * @example
 * import { COLOR_TOKENS } from './themes/colors';
 * <div style={{ color: cssVar(COLOR_TOKENS.PRIMARY) }} />
 */
export const COLOR_TOKENS = {
  // Surface
  SURFACE_APP: 'surface-app',
  SURFACE_PRIMARY: 'surface-primary',
  SURFACE_SECONDARY: 'surface-secondary',
  SURFACE_TERTIARY: 'surface-tertiary',
  SURFACE_OVERLAY: 'surface-overlay',
  
  // Text
  TEXT_PRIMARY: 'text-primary',
  TEXT_SECONDARY: 'text-secondary',
  TEXT_TERTIARY: 'text-tertiary',
  TEXT_DISABLED: 'text-disabled',
  TEXT_ON_PRIMARY: 'text-on-primary',
  
  // Brand/Accent
  PRIMARY: 'color-primary',
  PRIMARY_HOVER: 'color-primary-hover',
  SECONDARY: 'color-secondary',
  TERTIARY: 'color-tertiary',
  
  // Semantic
  SUCCESS: 'color-success',
  WARNING: 'color-warning',
  ERROR: 'color-error',
  INFO: 'color-info',
  
  // Borders
  BORDER_DEFAULT: 'border-default',
  BORDER_STRONG: 'border-strong',
  BORDER_SUBTLE: 'border-subtle',
  
  // Component-specific
  CELL_BG: 'cell-bg',
  CELL_BG_SELECTED: 'cell-bg-selected',
  CELL_BG_FOUND: 'cell-bg-found',
  CELL_TEXT: 'cell-text',
  CELL_TEXT_SELECTED: 'cell-text-selected',
  
  BUTTON_PRIMARY_BG: 'button-primary-bg',
  BUTTON_PRIMARY_TEXT: 'button-primary-text',
  BUTTON_SECONDARY_BG: 'button-secondary-bg',
  BUTTON_SECONDARY_TEXT: 'button-secondary-text',
  
  GLOW: 'glow-color',
};

// ══════════════════════════════════════════════════════════
// REACT HOOKS (Optional Enhancement)
// ══════════════════════════════════════════════════════════

/**
 * React hook to get and set current theme
 * 
 * @example
 * function ThemePicker() {
 *   const [theme, setTheme] = useTheme();
 *   return <select value={theme} onChange={e => setTheme(e.target.value)}>
 *     {themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
 *   </select>;
 * }
 * 
 * NOTE: Requires React import. Uncomment if using React:
 */
/*
import { useState, useEffect } from 'react';

export function useTheme() {
  const [theme, setThemeState] = useState(getCurrentTheme);
  
  useEffect(() => {
    const handleThemeChange = (e) => {
      setThemeState(e.detail.themeId);
    };
    
    window.addEventListener('themechange', handleThemeChange);
    return () => window.removeEventListener('themechange', handleThemeChange);
  }, []);
  
  return [theme, setTheme];
}

export function useColorScheme() {
  const [scheme, setSchemeState] = useState(getColorScheme);
  
  useEffect(() => {
    const handleSchemeChange = (e) => {
      setSchemeState(e.detail.scheme);
    };
    
    // Listen to manual changes
    window.addEventListener('colorschemechange', handleSchemeChange);
    
    // Listen to system preference changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e) => {
      const savedScheme = localStorage.getItem('lexicon-color-scheme');
      if (!savedScheme || savedScheme === 'auto') {
        setColorScheme('auto', false);
      }
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    
    return () => {
      window.removeEventListener('colorschemechange', handleSchemeChange);
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);
  
  return [scheme, setColorScheme];
}
*/

// ══════════════════════════════════════════════════════════
// EXPORTS
// ══════════════════════════════════════════════════════════

export default {
  themes,
  defaultTheme,
  getCurrentTheme,
  setTheme,
  getSavedTheme,
  initTheme,
  getCSSVar,
  setCSSVar,
  cssVar,
  getColorScheme,
  setColorScheme,
  toggleColorScheme,
  getLegacyTheme,
  COLOR_TOKENS,
};
