import { defineConfig } from 'vite'
export default defineConfig({
  publicDir: 'public/v5',
  build: { target: ['es2022', 'safari16.4'], chunkSizeWarningLimit: 850 },
})
