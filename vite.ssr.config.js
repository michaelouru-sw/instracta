import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Server build used only to pre-render public pages (see scripts/prerender.mjs).
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: {
    ssr: true, outDir: "dist-ssr", emptyOutDir: true, copyPublicDir: false,
    rollupOptions: { input: { "entry-server": "src/entry-server.jsx", seo: "src/seo/meta.js" }, output: { entryFileNames: "[name].js", format: "es" } },
  },
  ssr: { noExternal: true },
});
