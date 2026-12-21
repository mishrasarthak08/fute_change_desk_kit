import type { NextConfig } from "next";

// cacheComponents is left off on purpose: every page here depends on the
// logged-in user's cookie, so pages render fresh on each request.
// See docs/HOW_IT_WORKS.md ("Why cacheComponents is off").
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
