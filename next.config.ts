import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Required when opening the dev app via ngrok (otherwise /_next/* JS is blocked and buttons break)
  allowedDevOrigins: [
    "unexpressly-demagogic-berenice.ngrok-free.dev",
    "*.ngrok-free.dev",
  ],
};

export default nextConfig;
