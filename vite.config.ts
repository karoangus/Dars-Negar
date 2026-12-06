/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Enables root `index.html` to work seamlessly in BOTH:
 * 1) Static GitHub Pages legacy hosting from repository root `/` (using `./dist/assets/*`)
 * 2) Vite dev server (`npm run dev`) & Vite production build (`npm run build`) via `/src/main.tsx`
 */
function darsnegarDualModePlugin(): Plugin {
  return {
    name: 'darsnegar-dual-mode',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace(/<script[^>]*data-static-bundle[^>]*><\/script>\s*/g, '')
          .replace(/<link[^>]*data-static-bundle[^>]*\/?>\s*/g, '')
          .replace('</body>', '    <script type="module" src="/src/main.tsx"></script>\n  </body>');
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [darsnegarDualModePlugin(), react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
  build: {
    outDir: 'static',
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react'],
          seed: ['./src/data/seedData.ts'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
