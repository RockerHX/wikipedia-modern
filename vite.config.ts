import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  define: {
    __WIKIPEDIA_MODERN_DEV__: JSON.stringify(mode === "development"),
  },
  publicDir: "public",
  plugins: [{
    name: "extension-assets",
    enforce: "pre",
    transform(code, id) {
      if (mode === "development" && id.endsWith("/public/styles.css")) {
        return `@import "../src/styles/development.css";\n${code}`;
      }
    },
    buildStart() {
      this.addWatchFile("public/manifest.json");
      this.addWatchFile("public/_locales/en/messages.json");
      this.addWatchFile("public/_locales/zh_CN/messages.json");
      this.addWatchFile("public/_locales/zh_TW/messages.json");
    },
  }],
  build: {
    // Manifest V3 loads CSS at document_start, before the page has a head for inline styles.
    cssCodeSplit: false,
    cssMinify: mode !== "development",
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: "src/content.ts",
      output: {
        format: "iife",
        entryFileNames: "content.js",
        assetFileNames: ({ names }) => names[0]?.endsWith(".css") ? "styles.css" : "assets/[name]-[hash][extname]",
      },
    },
  },
}));
