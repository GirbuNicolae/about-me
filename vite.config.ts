/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://<user>.github.io/about-me/ on GitHub Pages.
export default defineConfig({
  base: '/about-me/',
  plugins: [react()],
  build: {
    // The lazy 3D chunk (three.js + Rapier's wasm) is big by nature; real budgets live in scripts/check-bundle.mjs.
    chunkSizeWarningLimit: 4000,
  },
  define: {
    // Shown on the /accessibility page as "last checked".
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
})
