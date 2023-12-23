import type { NextConfig } from 'next'

// Static export: `yarn build` emits a plain static site into ./prod_build,
// which the deploy workflow uploads as-is. No server features at runtime.
const nextConfig: NextConfig = {
  output: 'export',
  distDir: 'prod_build',
  images: { unoptimized: true },
}

export default nextConfig
