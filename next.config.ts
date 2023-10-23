import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the Next.js Dev Tools badge (the circled "N" that sits bottom-left in
  // `next dev`). It is injected by the framework and never ships in a
  // production build; this switches it off in development too.
  devIndicators: false,
};

export default nextConfig;
