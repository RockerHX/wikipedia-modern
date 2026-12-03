import { defineConfig } from "vite";

export default defineConfig({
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
});
