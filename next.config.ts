import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  // Liara's ~20m Docker build budget: tsc on alpine/small plans often times out.
  // Local `npx tsc --noEmit` is the source of truth for type safety.
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "9000" },
      { protocol: "http", hostname: "127.0.0.1", port: "9000" },
      { protocol: "https", hostname: "ubetter-api.liara.run" },
      { protocol: "https", hostname: "api.ubetterenergy.com" },
      { protocol: "https", hostname: "api.ubetterenergy.ir" },
      { protocol: "https", hostname: "ubetterenergy.ir" },
    ],
  },
};

export default nextConfig;
