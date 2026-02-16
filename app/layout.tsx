import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ThemeScript } from './ThemeScript'

export const metadata: Metadata = {
  title: 'Lexicon - Word Search Game',
  description: 'A modern word search puzzle game with daily challenges, multiple difficulty levels, and beautiful themes',
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-theme="cosmic">
      <head>
        <ThemeScript />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#080b20" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#f5f3ff" media="(prefers-color-scheme: light)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        
        {/* Color management for better rendering in WebViews and mobile browsers */}
        <meta httpEquiv="X-UA-Compatible" content="IE=edge,chrome=1" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#0d0d1a" />
        <meta name="msapplication-tap-highlight" content="no" />
      </head>
      <body style={{ margin: 0, padding: 0 }}>
        {/* Skip link for keyboard users */}
        <a href="#main-content" className="skip-link">
          Skip to game
        </a>
        
        {/* ARIA live region for screen reader announcements */}
        <div
          id="lexicon-announcer"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        />
        
        {children}
      </body>
    </html>
  )
}
