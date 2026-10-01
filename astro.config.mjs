import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://antonioribei.ro",
  redirects: {
    "/projects": "/#projects",
  },
});
