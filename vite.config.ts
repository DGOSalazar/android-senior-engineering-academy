import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { kotlinRunnerPlugin } from './server/kotlinRunner.ts'

export default defineConfig({
  // BASE_PATH is set by the GitHub Pages workflow (e.g. /android-senior-engineering-academy/).
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), kotlinRunnerPlugin()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: 'localhost', port: 5173 },
  preview: { host: 'localhost', port: 4173 },
  build: { chunkSizeWarningLimit: 5000 },
})
