import { defineConfig } from "vite";

export default defineConfig({
  root: "src/web",
  publicDir: false,
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
  },
  server: {
    port: 5173,
  },
});
