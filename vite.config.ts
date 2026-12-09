/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { headTags, noscriptText } from './src/lib/siteHead.ts'

/** Fills index.html's head and <noscript> from content.ts (see src/lib/siteHead.ts). */
function siteHead(): Plugin {
  let base = '/'
  return {
    name: 'about-me:site-head',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/<!-- site-head:[^>]*-->/, headTags(base))
          .replace('<!-- site-noscript -->', noscriptText()),
    },
  }
}

/** Preloads the bold heading font (the h1 on every page), so the first paint already has it. */
function preloadHeadingFont(): Plugin {
  let base = '/'
  return {
    name: 'about-me:preload-heading-font',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const font = Object.keys(ctx.bundle ?? {}).find((f) => /inter-latin-700-normal-[\w-]+\.woff2$/.test(f))
        if (!font) return []
        return [
          {
            tag: 'link',
            attrs: { rel: 'preload', href: `${base}${font}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head',
          },
        ]
      },
    },
  }
}

// Served from https://<user>.github.io/about-me/ on GitHub Pages, and from the root on Vercel (which sets VERCEL=1
// when it builds). VITE_BASE overrides both.
export default defineConfig({
  base: process.env.VITE_BASE ?? (process.env.VERCEL ? '/' : '/about-me/'),
  plugins: [react(), siteHead(), preloadHeadingFont()],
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
