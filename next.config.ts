import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
    // tw-animate-css only publishes a "style" export condition, which
    // Turbopack's resolver ignores → point straight at the dist file.
    resolveAlias: {
      "tw-animate-css": "./node_modules/tw-animate-css/dist/tw-animate.css",
    },
  },
  images: {
    // User-supplied content comes from arbitrary https hosts (Supabase
    // Storage, link thumbnails, YouTube). Next 16 blocks local/private IPs
    // by default, which covers the SSRF risk on the optimizer.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    qualities: [70, 75, 85],
  },
};

export default nextConfig;
