import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // En Windows, la terminal de VS Code puede abrir la carpeta como "c:\" en lugar
    // de "C:\", y con el pool por defecto Vitest no encuentra su propio runner.
    pool: "vmThreads",
    setupFiles: ["./vitest.setup.ts"],
  },
});
