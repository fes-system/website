import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://fes-system.org",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  compressHTML: true,
  // Emit scripts as files so the site CSP can use script-src 'self'
  // instead of allowing inline scripts.
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },
});
