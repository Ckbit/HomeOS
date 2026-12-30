import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          database: ["dexie", "dexie-react-hooks"],
          validation: ["zod"],
        },
      },
    },
  },
  plugins: [
    VitePWA({
      manifest: {
        lang: "pt-BR",
        description: "Gestão residencial local",
        name: "HomeOS",
        short_name: "HomeOS",
        start_url: "./",
        scope: "./",
        display: "standalone",
        theme_color: "#166a54",
        background_color: "#fafaf8",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: { globPatterns: ["**/*.{js,html,css,png,svg,webp,woff2}"] },
    }),
  ],
});
