import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow dev-only endpoints (e.g. HMR websocket) when the app is opened via LAN IP
  allowedDevOrigins: ["10.6.3.59"],
};

export default nextConfig;
