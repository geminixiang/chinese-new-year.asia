import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const yearPattern = /^\d{4}$/;

export default defineConfig(({ mode }) => {
  const year = yearPattern.test(String(mode)) ? String(mode) : "2027";
  const root = year === "2026"
    ? import.meta.dirname
    : resolve(import.meta.dirname, "sites", year);
  const entry = resolve(root, "index.html");

  if (!existsSync(entry)) {
    throw new Error(
      `The ${year} site has not been created yet. Expected ${entry}`
    );
  }

  return {
    root,
    publicDir: year === "2026" ? false : "public",
    build: {
      outDir: resolve(import.meta.dirname, "dist-years", year),
      emptyOutDir: true
    },
    server: {
      open: false
    },
    preview: {
      open: true
    }
  };
});
