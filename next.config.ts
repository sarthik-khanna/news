import type { NextConfig } from "next";

// News feeds are cached with time-based ISR (route `revalidate` + fetch
// `next.revalidate`), so this project uses the previous caching model rather
// than Cache Components.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Newsroom stories can carry a photo of up to 3 MB.
      bodySizeLimit: "4mb",
    },
  },
  images: {
    // Article images come from many publisher CDNs; render them directly
    // instead of proxying arbitrary hosts through the image optimizer.
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // The old per-language publish desk moved to the single admin dashboard.
    return [{ source: "/:lang(en|hi|pa)/newsroom", destination: "/admin", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
