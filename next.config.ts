import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These are read while running, which the build can't see by itself.
  outputFileTracingIncludes: {
    "/api/overlap": ["./data/**/*.json"],
    "/compare/**": ["./data/**/*.json", "./assets/*.ttf"],
  },
};

export default nextConfig;
