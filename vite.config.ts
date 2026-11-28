import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: null, // registration happens via virtual:pwa-register in the app
      manifest: {
        name: 'LevelUp 2027',
        short_name: 'LevelUp',
        description:
          'Pelacak kebiasaan, jurnal, dan roadmap lari 24 minggu menuju full marathon. Bekerja offline.',
        lang: 'id',
        display: 'standalone',
        start_url: '/today',
        scope: '/',
        theme_color: '#0B0F19',
        background_color: '#0B0F19',
        categories: ['productivity', 'health', 'lifestyle'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Hari Ini',
            short_name: 'Hari Ini',
            description: 'Buka ringkasan hari ini dan lakukan check-in',
            url: '/today',
            icons: [{ src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' }],
          },
          {
            name: 'Tambah kebiasaan',
            short_name: 'Tambah',
            description: 'Langsung buka formulir kebiasaan baru',
            url: '/today?add=1',
            icons: [{ src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' }],
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
        navigateFallback: 'index.html',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: './coverage',
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/app/routes.tsx',
        'src/types/**',
      ],
    },
  },
})
