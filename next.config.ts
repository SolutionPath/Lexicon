import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Enable source maps in production for better error tracing
  productionBrowserSourceMaps: true,
}

export default nextConfig
