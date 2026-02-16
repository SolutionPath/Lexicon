/**
 * Browser Compatibility Utilities
 * Provides safe wrappers and feature detection for cross-browser support
 */

// ═══════════════════════════════════════════════════════════
// RESIZE OBSERVER WRAPPER
// ═══════════════════════════════════════════════════════════

export interface SafeResizeObserverEntry {
  contentRect: DOMRectReadOnly | DOMRect;
}

export interface SafeResizeObserverDisconnect {
  disconnect: () => void;
}

/**
 * Safe ResizeObserver wrapper with fallback to window resize event
 * @param element - Element to observe
 * @param callback - Callback function receiving entries
 * @returns Object with disconnect method
 */
export function safeResizeObserver(
  element: HTMLElement,
  callback: (entries: SafeResizeObserverEntry[]) => void
): SafeResizeObserverDisconnect {
  if (typeof ResizeObserver === 'undefined') {
    // Fallback to resize event for older browsers
    const handler = () => {
      callback([{ contentRect: element.getBoundingClientRect() }]);
    };
    window.addEventListener('resize', handler);
    handler(); // Initial call
    return { disconnect: () => window.removeEventListener('resize', handler) };
  }
  
  const ro = new ResizeObserver((entries) => {
    callback(entries.map(e => ({ contentRect: e.contentRect })));
  });
  ro.observe(element);
  return ro;
}

// ═══════════════════════════════════════════════════════════
// WEBGL DETECTION
// ═══════════════════════════════════════════════════════════

let webGLSupported: boolean | null = null;

/**
 * Detect WebGL support
 * @returns true if WebGL is available
 */
export function supportsWebGL(): boolean {
  if (webGLSupported !== null) return webGLSupported;
  
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    webGLSupported = Boolean(gl);
  } catch {
    webGLSupported = false;
  }
  
  return webGLSupported;
}

/**
 * Check if device is likely low-end (for performance adaptations)
 * @returns true if device appears to be low-end
 */
export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  
  // Check hardware concurrency (CPU cores)
  const cores = navigator.hardwareConcurrency;
  if (typeof cores === 'number' && cores <= 2) return true;
  
  // Check device memory (if available)
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (typeof memory === 'number' && memory <= 2) return true;
  
  // Check network connection
  const connection = (navigator as Navigator & {
    connection?: {
      effectiveType?: string;
      saveData?: boolean;
    };
  }).connection;
  
  if (connection?.saveData) return true;
  if (connection?.effectiveType && ['slow-2g', '2g'].includes(connection.effectiveType)) {
    return true;
  }
  
  return false;
}

// ═══════════════════════════════════════════════════════════
// VIBRATION API WRAPPER
// ═══════════════════════════════════════════════════════════

/**
 * Safe vibration wrapper - fails silently on unsupported browsers
 * @param pattern - Vibration pattern in ms
 */
export function safeVibrate(pattern: number | number[]): void {
  try {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Silently ignore - vibration is optional enhancement
  }
}

/**
 * Haptic feedback presets
 */
export const haptics = {
  light: () => safeVibrate(8),
  medium: () => safeVibrate(15),
  heavy: () => safeVibrate(25),
  success: () => safeVibrate([12, 40, 12]),
  error: () => safeVibrate([30, 50, 30]),
  selection: () => safeVibrate([5, 20, 5]),
};

// ═══════════════════════════════════════════════════════════
// CSS FEATURE DETECTION
// ═══════════════════════════════════════════════════════════

/**
 * Safe CSS.supports wrapper
 * @param property - CSS property
 * @param value - CSS value
 * @returns true if supported
 */
export function supportsCss(property: string, value: string): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    return false;
  }
  return CSS.supports(property, value);
}

/**
 * Detect CSS capabilities for progressive enhancement
 */
export interface CSSCapabilities {
  backdropFilter: boolean;
  gradientText: boolean;
  colorMix: boolean;
  dvh: boolean;
  containerQueries: boolean;
  subgrid: boolean;
}

let cachedCapabilities: CSSCapabilities | null = null;

export function getCSSCapabilities(): CSSCapabilities {
  if (cachedCapabilities) return cachedCapabilities;
  
  cachedCapabilities = {
    backdropFilter: supportsCss('backdrop-filter', 'blur(10px)') || 
                    supportsCss('-webkit-backdrop-filter', 'blur(10px)'),
    gradientText: supportsCss('background-clip', 'text') ||
                  supportsCss('-webkit-background-clip', 'text'),
    colorMix: supportsCss('color', 'color-mix(in srgb, red, blue)'),
    dvh: supportsCss('height', '100dvh'),
    containerQueries: supportsCss('container-type', 'inline-size'),
    subgrid: supportsCss('grid-template-rows', 'subgrid'),
  };
  
  return cachedCapabilities;
}

// ═══════════════════════════════════════════════════════════
// AUDIO CONTEXT WRAPPER
// ═══════════════════════════════════════════════════════════

type AudioContextClass = typeof AudioContext;

/**
 * Get AudioContext constructor with webkit fallback
 */
export function getAudioContextClass(): AudioContextClass | null {
  if (typeof window === 'undefined') return null;
  
  const win = window as Window & {
    AudioContext?: AudioContextClass;
    webkitAudioContext?: AudioContextClass;
  };
  
  return win.AudioContext || win.webkitAudioContext || null;
}

/**
 * Create AudioContext with webkit fallback
 */
export function createAudioContext(): AudioContext | null {
  const AudioContextClass = getAudioContextClass();
  if (!AudioContextClass) return null;
  
  try {
    return new AudioContextClass();
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════
// MEDIA QUERY LISTENER WRAPPER
// ═══════════════════════════════════════════════════════════

/**
 * Safe matchMedia listener with legacy support
 * @param mediaQuery - Media query string
 * @param callback - Change callback
 * @returns Cleanup function
 */
export function safeMatchMedia(
  mediaQuery: string,
  callback: (matches: boolean) => void
): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => {};
  }
  
  const mql = window.matchMedia(mediaQuery);
  const handler = (e: MediaQueryListEvent | MediaQueryList) => {
    callback(e.matches);
  };
  
  // Initial call
  callback(mql.matches);
  
  // Modern API
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }
  
  // Legacy API (Safari < 14)
  // @ts-ignore - Legacy API that may or may not be in type definitions
  mql.addListener(handler);
  // @ts-ignore - Legacy API that may or may not be in type definitions
  return () => mql.removeListener(handler);
}

// ═══════════════════════════════════════════════════════════
// INTERSECTION OBSERVER WRAPPER
// ═══════════════════════════════════════════════════════════

/**
 * Safe IntersectionObserver with fallback
 * @param callback - Intersection callback
 * @param options - Observer options
 * @returns Observer instance or mock
 */
export function safeIntersectionObserver(
  callback: IntersectionObserverCallback,
  options?: IntersectionObserverInit
): IntersectionObserver | { observe: () => void; unobserve: () => void; disconnect: () => void } {
  if (typeof IntersectionObserver === 'undefined') {
    // Fallback: treat everything as visible
    return {
      observe: () => {},
      unobserve: () => {},
      disconnect: () => {},
    };
  }
  
  return new IntersectionObserver(callback, options);
}

// ═══════════════════════════════════════════════════════════
// PERFORMANCE UTILITIES
// ═══════════════════════════════════════════════════════════

/**
 * Request idle callback with fallback
 */
export function safeRequestIdleCallback(
  callback: IdleRequestCallback,
  options?: IdleRequestOptions
): number {
  if (typeof requestIdleCallback === 'function') {
    return requestIdleCallback(callback, options);
  }
  
  // Fallback to setTimeout
  return window.setTimeout(() => {
    callback({
      didTimeout: false,
      timeRemaining: () => 50,
    });
  }, 1) as unknown as number;
}

/**
 * Cancel idle callback with fallback
 */
export function safeCancelIdleCallback(handle: number): void {
  if (typeof cancelIdleCallback === 'function') {
    cancelIdleCallback(handle);
  } else {
    clearTimeout(handle);
  }
}

// ═══════════════════════════════════════════════════════════
// BROWSER DETECTION (Use sparingly - prefer feature detection)
// ═══════════════════════════════════════════════════════════

export interface BrowserInfo {
  isIOS: boolean;
  isAndroid: boolean;
  isSafari: boolean;
  isWebView: boolean;
  isSamsungInternet: boolean;
}

export function getBrowserInfo(): BrowserInfo {
  if (typeof navigator === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isSafari: false,
      isWebView: false,
      isSamsungInternet: false,
    };
  }
  
  const ua = navigator.userAgent || '';
  
  return {
    isIOS: /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    isAndroid: /Android/.test(ua),
    isSafari: /Safari/.test(ua) && !/Chrome/.test(ua) && !/CriOS/.test(ua),
    isWebView: /wv\)|FBAN|FBAV|Instagram|WhatsApp|Twitter|Line|LinkedIn/.test(ua),
    isSamsungInternet: /SamsungBrowser/.test(ua),
  };
}
