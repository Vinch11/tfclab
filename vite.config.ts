import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { isolateOfflineShell, onlineNavigation } from "./src/lib/pwaDelivery";
import { checkedPlanRelease, readDeclaration } from "./scripts/preproduction/plan-release-source.mjs";

// https://vitejs.dev/config/
const BUILD_DATE = process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000) : new Date();
const pad = (n: number) => String(n).padStart(2, "0");
const APP_VERSION = `${BUILD_DATE.getFullYear()}.${pad(BUILD_DATE.getMonth() + 1)}.${pad(BUILD_DATE.getDate())}-${pad(BUILD_DATE.getHours())}${pad(BUILD_DATE.getMinutes())}`;

export default defineConfig(async ({ mode, command }) => {
 const root = __dirname;
 const PLAN_RELEASE = command === "build"
   ? (await checkedPlanRelease(root, process.env.TFCL_PLAN_RELEASE_INFO ? JSON.parse(process.env.TFCL_PLAN_RELEASE_INFO) : undefined)).info
   : readDeclaration(root);
 return {
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __PLAN_RELEASE_INFO__: JSON.stringify(PLAN_RELEASE),
    __BUILD_TIME__: JSON.stringify(BUILD_DATE.toISOString()),
    // Main app uses the stable public runtime; the detached coach build overrides this with its hashed runtime.
    __DET_CLIENT_PATH__: JSON.stringify("/__det/v1/client.mjs"),
  },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    { name: "plan-release-metadata", generateBundle() { this.emitFile({ type: "asset", fileName: "plan-release.json", source: JSON.stringify(PLAN_RELEASE) }); } } satisfies Plugin,
    // Dev only: serve the DET worker archive as raw bytes (Vite would add Content-Encoding: gzip and break its integrity check).
    { name: "det-raw-gzip", configureServer(server) { server.middlewares.use((req, res, next) => {
      const url = (req.url ?? "").split("?")[0];
      if (!/^\/__det\/v1\/[\w.-]+\.gz$/.test(url)) return next();
      const file = path.join(__dirname, "public", url);
      if (!fs.existsSync(file)) return next();
      res.setHeader("Content-Type", "application/octet-stream"); res.setHeader("Cache-Control", "no-cache");
      res.end(fs.readFileSync(file));
    }); } } satisfies Plugin,
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "favicon.png", "apple-touch-icon-180x180.png", "pwa-192x192.png", "pwa-512x512.png"],
      manifest: {
        name: "Two For Coaching Lab",
        short_name: "2FC Lab",
        description: "Laboratoire de performance - Analyse physiologique staff-grade",
        theme_color: "#0d1117",
        background_color: "#e9f1f7",
        display: "standalone",
        orientation: "any",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png"
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable"
          }
        ]
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10MB pour accommoder les librairies PDF
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,woff,ttf,json}", "**/auth-track-mobile-*.webp"],
        // The build probe must describe the hosted release, not an installed PWA's old cache.
        globIgnores: ["**/node_modules/**/*", "**/plan-release.json"],
        // The precached HTML is reserved for offline fallback. Online navigation
        // must not resolve / or /index.html to an old precache entry.
        directoryIndex: null,
        manifestTransforms: [isolateOfflineShell],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname === "/plan-release.json",
            handler: "NetworkOnly",
            options: { fetchOptions: { cache: "no-store" } }
          },
          onlineNavigation,
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Ensure templates (.docx) are fetched as binary and never replaced by app-shell
            urlPattern: /\/program-templates\/.*\.docx$/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "docx-templates",
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30
              }
            }
          }
        ]
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
 };
});

