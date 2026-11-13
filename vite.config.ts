import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const host = process.env.TAURI_DEV_HOST

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered from src/main.tsx so the service worker is skipped in the
      // Tauri shell, where the custom protocol cannot host one.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Breathe — Breathing Visualizer',
        short_name: 'Breathe',
        description:
          'A calm, no-signup breathing visualizer with ten guided techniques, adjustable pace and optional audio cues.',
        lang: 'en',
        theme_color: '#05080f',
        background_color: '#05080f',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        categories: ['health', 'lifestyle'],
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: [
          '**/*.{js,css,html,svg,png,ico,woff,woff2,webmanifest}',
        ],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        // Social previews and the stale template sprite are not needed offline.
        globIgnores: ['**/og.png', '**/icons.svg'],
      },
    }),
  ],
  // Keep Rust compiler output visible when Tauri wraps the dev server.
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: 'ws', host, port: 1421 } : undefined,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
})
