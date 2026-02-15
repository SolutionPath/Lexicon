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
              
              // Detect simplified rendering (no user-agent sniffing!)
              const supportsAdvanced = CSS.supports('background-clip', 'text') 
                && CSS.supports('mix-blend-mode', 'screen');
              
              // Apply data attributes BEFORE first paint
              document.documentElement.setAttribute('data-color-scheme', colorScheme);
              document.documentElement.setAttribute('data-simplified-rendering', supportsAdvanced ? 'false' : 'true');
              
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
