import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Re-visiting a tab within 30 s reuses the rendered page instead of a server round trip.
  // Every write calls router.refresh(), which clears this cache, so data is never stale after a log.
  experimental: { staleTimes: { dynamic: 30 } },
  // The three learning roadmaps live under the Roadmap tab; old links and bookmarks keep working.
  async redirects() {
    return [
      { source: "/dutch", destination: "/roadmap/dutch", permanent: false },
      { source: "/money/learn", destination: "/roadmap/money", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // Baseline hardening that can't break Clerk, the OSM run maps or the inline theme script:
        // no framing (clickjacking), no MIME sniffing, no plugins, no <base> hijack, and page URLs never leak
        // to other sites in the Referer header. Geolocation stays on for the run timer's GPS.
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=(), usb=()" },
        ],
      },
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
