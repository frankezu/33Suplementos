import type { NextConfig } from "next";

// Sin Cache Components ni Partial Prefetching: la caché del prototipo es
// `export const revalidate` por página (modelo de caché anterior de Next 16).
const nextConfig: NextConfig = {
  // No generar AGENTS.md ni recordatorios de actualización para agentes de IA.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Fotos de productos: solo las del bucket público de Supabase Storage.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
