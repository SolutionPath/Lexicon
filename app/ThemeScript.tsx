/**
 * Inline script to set theme and color scheme BEFORE first paint
 * Prevents flash of unstyled content (FOUC)
 * 
 * This runs synchronously in <head> before any rendering
 */
export function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            try {
              // Detect color scheme preference
              const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              const savedScheme = localStorage.getItem('lexicon-color-scheme');
              let colorScheme = savedScheme || (prefersDark ? 'dark' : 'light');
              
              // Handle 'auto' preference
              if (colorScheme === 'auto') {
                colorScheme = prefersDark ? 'dark' : 'light';
              }
              
              // Detect simplified rendering (CSS.supports + fallback UA check for known problematic browsers)
              const supportsAdvanced = CSS.supports('background-clip', 'text') 
                && CSS.supports('mix-blend-mode', 'screen');
              
              // Fallback: known problematic browsers that pass CSS.supports but still have rendering issues
              const ua = navigator.userAgent || "";
              const isProblematicBrowser = /WhatsApp|FBAN|FBAV|Instagram|Twitter|Line|SamsungBrowser|wv\)|FB_IAB|LinkedIn/i.test(ua);
              
              // Use simplified rendering if CSS doesn't support advanced features OR is a known problematic browser
              const needsSimplifiedRendering = !supportsAdvanced || isProblematicBrowser;
              
              // Apply data attributes BEFORE first paint
              document.documentElement.setAttribute('data-color-scheme', colorScheme);
              document.documentElement.setAttribute('data-simplified-rendering', needsSimplifiedRendering ? 'true' : 'false');
              
              // Restore saved theme (if any)
              const savedTheme = localStorage.getItem('lexicon-theme');
              if (savedTheme) {
                document.documentElement.setAttribute('data-theme', savedTheme);
              } else {
                document.documentElement.setAttribute('data-theme', 'cosmic'); // default
              }
            } catch (e) {
              // Fallback to defaults on error
              document.documentElement.setAttribute('data-theme', 'cosmic');
              document.documentElement.setAttribute('data-color-scheme', 'dark');
              document.documentElement.setAttribute('data-simplified-rendering', 'false');
            }
          })();
        `,
      }}
    />
  );
}
