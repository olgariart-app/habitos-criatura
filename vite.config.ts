/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // se registra en src/platform/updates.ts para buscar versiones nuevas al volver a la app
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Hábitos y criatura',
        short_name: 'Criatura',
        description: 'Seguimiento de hábitos con una criatura virtual',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#f2f5f3',
        theme_color: '#f2f5f3',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Nombre propio de la caché: esta app y habitos-jardin se publican en el mismo dominio.
        cacheId: 'habitos-criatura',
        globPatterns: ['**/*.{js,css,html,png,svg,webp,woff2,webmanifest}'],
        // Los modelos de los animales se guardan al verlos por primera vez: así la app no descarga los que nadie usa
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/habitos-criatura/') && url.pathname.endsWith('.glb'),
            handler: 'CacheFirst',
            options: { cacheName: 'habitos-criatura-modelos', expiration: { maxEntries: 60 } },
          },
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
  },
});
