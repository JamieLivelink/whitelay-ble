import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The image route reads sprites from disk via a dynamic path, which file tracing can't detect.
  // Without this the generated sprites aren't bundled into the serverless function on Vercel.
  outputFileTracingIncludes: {
    "/api/image/**": ["./sprites/generated/**/*.png"],
  },
};

export default nextConfig;
