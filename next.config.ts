import type { NextConfig } from "next";

// Tailwind v4 runs through PostCSS; Next.js handles CSS Modules natively.
const nextConfig: NextConfig = {
  experimental: { agentUpgrade: "security" },
  serverExternalPackages: ["firebase-admin"],
  async redirects() {
    return [
      {
        source: "/how-it-works",
        destination: "/#how-it-works",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;

