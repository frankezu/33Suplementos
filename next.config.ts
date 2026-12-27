import type { NextConfig } from "next";

// Sin Cache Components ni Partial Prefetching: la caché del prototipo es
// `export const revalidate` por página (modelo de caché anterior de Next 16).
const { SUPABASE_URL } = process.env;

const nextConfig: NextConfig = {
  // No generar AGENTS.md ni recordatorios de actualización para agentes de IA.
  agentRules: false,
  // En `npm run dev`, Next escribe en la terminal los argumentos de cada acción del panel
  // (códigos, mails, notas).
  logging: { serverFunctions: false },
  experimental: {
    agentUpgrade: false,
    // Las fotos suben por una acción del panel: hasta 3 MB, más lo que suma el formulario.
    // Netlify corta cerca de 4,5 MB.
    serverActions: { bodySizeLimit: "3500kb" },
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
