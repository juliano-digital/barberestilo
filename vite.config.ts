import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      manifest: false,
      devOptions: { enabled: false },
      workbox: {
        globPatterns: ['**/*.{html,js,mjs,css,ico,png,svg,webp,jpg,jpeg,avif,gif,woff,woff2,ttf,otf,webmanifest}'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [{
          urlPattern: /\/(?:models\/face_landmarker\.task|mediapipe\/wasm\/vision_wasm_internal\.(?:js|wasm))$/,
          handler: 'CacheFirst',
          options: {
            cacheName: 'haircut-preview-assets',
            expiration: { maxEntries: 3, maxAgeSeconds: 60 * 60 * 24 * 365 },
            cacheableResponse: { statuses: [200] },
          },
        }],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
});
