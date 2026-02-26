import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["novel"],
  output: "standalone",
};

export default nextConfig;
