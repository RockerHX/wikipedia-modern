import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  define: {
    __WIKIPEDIA_MODERN_DEV__: JSON.stringify(mode === "development"),
  },
  publicDir: "public",
  plugins: [{
    name: "watch-extension-assets",
    buildStart() {
      this.addWatchFile("public/styles.css");
      this.addWatchFile("public/manifest.json");
    },
  }],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: "src/content.ts",
      output: {
        format: "iife",
        entryFileNames: "content.js",
      },
    },
  },
}));
