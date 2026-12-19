import { defineConfig } from 'vite'
export default defineConfig({
  publicDir: 'public/v4',
  build: { target: ['es2022', 'safari16.4'], chunkSizeWarningLimit: 850 },
})
