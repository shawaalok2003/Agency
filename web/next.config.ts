import type { NextConfig } from "next";

const backendUrl = (process.env.SERVER_URL || "http://localhost:4000").trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
