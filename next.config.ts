import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

// @serwist/next warns under `next dev --turbopack` even though it's already
// disabled outside production (disable below) — this is cosmetic, not a bug.
process.env.SERWIST_SUPPRESS_TURBOPACK_WARNING = "1";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.1.7"],
  // @serwist/next always injects a webpack() config (even when `disable` is
  // true below), which Next 16's Turbopack dev server otherwise flags as a
  // likely mistake. This acknowledges it's intentional.
  turbopack: {},
  experimental: {
    // Clinical server data must not be reused as a stale client-route snapshot.
    staleTimes: {
      dynamic: 0,
      static: 180,
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Camera is needed for QR scanning at /scan; nothing uses the microphone.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
        ],
      },
      {
        source: "/:all*(svg|jpg|jpeg|png|webp|avif|ico|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV !== "production",
  // The SW's offline fallback (app/sw.ts) serves /offline from the precache,
  // but it is a page route, not a public/ file, so it must be listed explicitly.
  additionalPrecacheEntries: [{ url: "/offline", revision: process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()) }],
});

export default withSerwist(nextConfig);
