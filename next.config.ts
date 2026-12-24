import type { NextConfig } from "next";

// Sin Cache Components ni Partial Prefetching: la caché del prototipo es
// `export const revalidate` por página (modelo de caché anterior de Next 16).
const { SUPABASE_URL } = process.env;

const nextConfig: NextConfig = {
  // No generar AGENTS.md ni recordatorios de actualización para agentes de IA.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Fotos de productos: solo las públicas de Supabase Storage de este proyecto.
  images: {
    remotePatterns: SUPABASE_URL
      ? [
          {
            protocol: "https",
            hostname: new URL(SUPABASE_URL).hostname,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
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
