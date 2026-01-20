import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { comlink } from 'vite-plugin-comlink'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    vue(),
    comlink()
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  worker: {
    plugins: () => [comlink()]
  },
  optimizeDeps: {
    exclude: ['opencascade.js']
  },
  build: {
    target: 'esnext'
  },
  assetsInclude: ['**/*.wasm']
})
