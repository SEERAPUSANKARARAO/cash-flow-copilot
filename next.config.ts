import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server bundle for a small Docker image
  // (used by the Hugging Face Space / any container host).
  output: "standalone",
};

export default nextConfig;
