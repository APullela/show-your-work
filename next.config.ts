import type { NextConfig } from "next";
import { OLD_SITES, SITE } from "./src/lib/site";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // The app's old addresses forward to the new one.
  async redirects() {
    return OLD_SITES.map((old) => ({
      source: "/:path((?!api/).*)",
      has: [{ type: "host" as const, value: new URL(old).host }],
      destination: `${SITE}/:path`,
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
