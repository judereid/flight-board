import { defineConfig } from "vite";

// Frontend root is web/; build output (web/dist) is served by the backend.
export default defineConfig({
  build: { outDir: "dist", emptyOutDir: true },
});
