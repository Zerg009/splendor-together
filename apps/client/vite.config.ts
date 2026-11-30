import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// GitHub Pages serves a project site from /<repo-name>/, not /, so assets must be built with
// that prefix. BASE_PATH is set by the deploy workflow; local dev and a user/org Pages site
// (or any other host serving from the domain root) both want the default "/".
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
});
