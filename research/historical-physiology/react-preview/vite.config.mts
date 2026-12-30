/** Separate synthetic QA build; never adds a production route or reads app env files. */
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";
const preview = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(preview, "../../..");
export default defineConfig({
  root: preview,
  envDir: preview,
  base: "./",
  publicDir: false,
  resolve: { alias: { "@": resolve(root, "src") } },
  css: { postcss: root },
  esbuild: { jsx: "automatic" },
  server: { host: "127.0.0.1", fs: { allow: [root] } },
  preview: { host: "127.0.0.1" },
  build: { outDir: resolve(root, ".research-private/react-signature-dist"), emptyOutDir: true }
});
