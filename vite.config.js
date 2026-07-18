import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Base stays '/' — correct for a Cloudflare Pages root deploy.
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Parking Manager',
        short_name: 'Parking',
        description: 'Parking entry & revenue tracker for cars and bikes',
        theme_color: '#0a1120',
        background_color: '#0a1120',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        navigateFallback: '/index.html',
        // No runtimeCaching for the Supabase origin on purpose:
        // parking numbers must always be live, so data requests hit the network.
      },
      // Service worker is off during `npm run dev`.
      // Test install/offline via `npm run build` + `npm run preview`.
      devOptions: { enabled: false },
    }),
  ],
})
