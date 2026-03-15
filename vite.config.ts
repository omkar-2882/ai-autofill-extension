import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import svgr from "vite-plugin-svgr";

// copy manifest to dist as-is
export default defineConfig({
  plugins: [react(), svgr()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'index.html')
      },
      output: {
        entryFileNames: (chunk) => {
          // Keep structure for content scripts/background by specifying manual file names later if needed
          return `assets/[name].js`
        }
      }
    }
  }
})
