import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The API reads these files while running, which the build can't see by itself.
  outputFileTracingIncludes: {
    "/api/overlap": ["./data/**/*.json"],
  },
};

export default nextConfig;
