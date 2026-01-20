import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    vue({
      customElement: true,
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    lib: {
      entry: {
        'sketchpile-cad': resolve(__dirname, 'src/main.ce.ts'),
        'sketchpile-vue': resolve(__dirname, 'src/main.ts'),
      },
      formats: ['es', 'umd'],
      name: 'SketchPileCAD',
      fileName: (format, entryName) => `${entryName}.${format}.js`,
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue',
        },
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'style.css') {
            return 'sketchpile-cad.css'
          }
          return assetInfo.name || ''
        },
      },
    },
    cssCodeSplit: false,
    target: 'esnext',
    minify: 'terser',
    sourcemap: true,
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
})
