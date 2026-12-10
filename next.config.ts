import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Re-visiting a tab within 30 s reuses the rendered page instead of a server round trip.
  // Every write calls router.refresh(), which clears this cache, so data is never stale after a log.
  experimental: { staleTimes: { dynamic: 30 } },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
