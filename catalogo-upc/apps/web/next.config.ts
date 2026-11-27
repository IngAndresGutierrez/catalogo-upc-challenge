import path from "node:path";
import { config } from "dotenv";
import type { NextConfig } from "next";

// El .env de la solución vive en catalogo-upc/ (se versiona, requisito del PDF).
// No sirve loadEnvConfig de @next/env: Next ya lo invocó para apps/web y devuelve su caché.
config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Las rutas protegidas dependen de la sesión en localStorage (PDF §7) y no pueden
    // prerenderizarse: solo se validan los segmentos que declaran `instant` (D-13).
    instantInsights: { validationLevel: "manual-warning" },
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
