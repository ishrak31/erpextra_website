import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import path from 'node:path'

const outDir = path.resolve(
  fileURLToPath(new URL('.', import.meta.url)),
  '../erpextra_website/public/frontend'
)

export default defineConfig(({ command }) => ({
  plugins: [vue(), tailwindcss()],
  base: command === 'serve' ? '/' : '/assets/erpextra_website/frontend/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir,
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/index.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  server: {
    host: true,
    port: 8080,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: process.env.FRAPPE_URL || 'http://127.0.0.1:8001',
        changeOrigin: true,
      },
      '/files': {
        target: process.env.FRAPPE_URL || 'http://127.0.0.1:8001',
        changeOrigin: true,
      },
      '^/assets/(?!erpextra_website/frontend/)': {
        target: process.env.FRAPPE_URL || 'http://127.0.0.1:8001',
        changeOrigin: true,
      },
    },
  },
}))
