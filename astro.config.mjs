import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://fes-system.org",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  compressHTML: true,
});
