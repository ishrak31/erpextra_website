import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import path from 'node:path'

const frontendRoot = fileURLToPath(new URL('.', import.meta.url))
const frappeOutDir = path.resolve(frontendRoot, '../erpextra_website/public/frontend')
const vercelOutDir = path.resolve(frontendRoot, 'dist')

export default defineConfig(({ command }) => {
  const isVercel = Boolean(process.env.VERCEL) || process.env.VITE_DEPLOY_TARGET === 'vercel'
  const isStandalone = process.env.VITE_STANDALONE
    ? process.env.VITE_STANDALONE === 'true'
    : isVercel && !process.env.VITE_FRAPPE_URL

  return {
    plugins: [vue(), tailwindcss()],
    base: command === 'serve' || isVercel ? '/' : '/assets/erpextra_website/frontend/',
    define: {
      __ERPEXTRA_STANDALONE__: JSON.stringify(isStandalone),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      outDir: isVercel ? vercelOutDir : frappeOutDir,
      emptyOutDir: true,
      rollupOptions: isVercel
        ? undefined
        : {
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
      fs: {
        allow: ['..'],
      },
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
  }
})
