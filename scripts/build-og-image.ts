// npm run og: makes the link-preview image (public/og-image.png, 1200×630), the home-screen icon
// (public/apple-touch-icon.png, 180×180) and the favicon (public/favicon.svg) from content.ts, by drawing an HTML
// template in Playwright's Chromium. The files are committed, so builds and CI need no browser.
// Set PW_CHROMIUM_PATH to use a particular Chromium.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { journey, profile, site } from '../src/content.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = (file: string) => join(root, 'public', file)
const dataUrl = (file: string, type: string) => `data:${type};base64,${readFileSync(file).toString('base64')}`

const photo = dataUrl(pub(profile.photo.src), 'image/jpeg')
const font = (weight: number) =>
  dataUrl(join(root, 'node_modules', '@fontsource', 'inter', 'files', `inter-latin-${weight}-normal.woff2`), 'font/woff2')
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const initials = profile.name
  .split(' ')
  .map((part) => part[0])
  .join('')

const style = `
  @font-face { font-family: Inter; font-weight: 600; src: url(${font(600)}) format('woff2'); }
  @font-face { font-family: Inter; font-weight: 700; src: url(${font(700)}) format('woff2'); }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: Inter, sans-serif; }
`

// The card: photo, name, headline, the trip with each country's flag colours, and a strip of road.
const card = `<!doctype html><html><head><style>${style}
  .card { width: 1200px; height: 630px; position: relative; overflow: hidden; color: #f8fafc;
    background: radial-gradient(circle at 85% 10%, #1e3a8a 0, transparent 55%), #0f172a; }
  .main { position: absolute; inset: 0 0 150px; display: flex; align-items: center; gap: 56px; padding: 0 80px; }
  .photo { width: 270px; height: 270px; border-radius: 50%; object-fit: cover; border: 8px solid #fbbf24; flex-shrink: 0; }
  h1 { font-size: 76px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.05; }
  .headline { margin-top: 18px; font-size: 32px; font-weight: 600; color: #cbd5e1; line-height: 1.3; }
  .trip { margin-top: 28px; display: flex; gap: 18px; align-items: center; font-size: 28px; font-weight: 600; }
  .flag { display: inline-flex; width: 42px; height: 28px; border-radius: 4px; overflow: hidden; margin-right: 10px; vertical-align: -4px; }
  .flag i { flex: 1; }
  .arrow { color: #fbbf24; }
  .road { position: absolute; left: 0; right: 0; bottom: 0; height: 150px; background: #334155; border-top: 10px solid #94a3b8; }
  .road::after { content: ''; position: absolute; left: 0; right: 0; top: 64px; height: 10px;
    background: repeating-linear-gradient(90deg, #f8fafc 0 70px, transparent 70px 130px); }
  .url { position: absolute; right: 40px; bottom: 18px; font-size: 22px; font-weight: 600; color: #e2e8f0; z-index: 1; }
</style></head><body><div class="card">
  <div class="main">
    <img class="photo" src="${photo}" alt="">
    <div>
      <h1>${escape(profile.name)}</h1>
      <p class="headline">${escape(profile.shortHeadline)}</p>
      <p class="trip">${journey
        .map(
          (leg) =>
            `<span><span class="flag">${leg.flagColours.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${escape(leg.country)}</span>`,
        )
        .join('<span class="arrow">→</span>')}</p>
    </div>
  </div>
  <div class="road"></div>
  <p class="url">${escape(site.url.replace(/^https:\/\//, '').replace(/\/$/, ''))}</p>
</div></body></html>`

const icon = `<!doctype html><html><head><style>${style}
  img { width: 180px; height: 180px; object-fit: cover; display: block; }
</style></head><body><img src="${photo}" alt=""></body></html>`

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
const page = await browser.newPage({ viewport: { width: site.image.width, height: site.image.height } })
await page.setContent(card)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: pub(site.image.src) })
await page.setViewportSize({ width: 180, height: 180 })
await page.setContent(icon)
await page.screenshot({ path: pub('apple-touch-icon.png') })
await browser.close()

// The tab icon: initials on the site's blue, as plain SVG (scales to any size).
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#1d4ed8"/>
  <rect x="0" y="50" width="64" height="14" fill="#0f172a"/>
  <rect x="8" y="56" width="12" height="3" fill="#fbbf24"/><rect x="28" y="56" width="12" height="3" fill="#fbbf24"/><rect x="48" y="56" width="10" height="3" fill="#fbbf24"/>
  <text x="32" y="38" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="700" font-size="28" fill="#ffffff">${escape(initials)}</text>
</svg>
`
writeFileSync(pub('favicon.svg'), favicon)
console.log(`Wrote public/${site.image.src}, public/apple-touch-icon.png and public/favicon.svg`)
