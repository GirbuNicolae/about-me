// Fails the build if the JavaScript loaded on first paint grows past the budget.
// The 3D world is lazy-loaded in its own chunk and has a separate, larger budget.
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const INITIAL_BUDGET_KB = 150 // gzip, scripts referenced by index.html
const TOTAL_BUDGET_KB = 1500 // gzip, every JS chunk (3D scene budget from the plan)
const MODELS_BUDGET_KB = 750 // raw, all car .glb files together (served as they are)
// What the 3D world downloads: lazy JS (gzip) + car models (raw: GitHub Pages may not compress .glb files).
// JS alone keeps the plan's 1.5 MB (TOTAL_BUDGET_KB); the models add about 470 KB on top.
const DOWNLOAD_3D_BUDGET_KB = 1750

const dist = 'dist'
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const gz = (file) => gzipSync(readFileSync(file)).length / 1024
const assets = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.js'))

const initial = assets.filter((f) => html.includes(f)).reduce((kb, f) => kb + gz(join(dist, 'assets', f)), 0)
const total = assets.reduce((kb, f) => kb + gz(join(dist, 'assets', f)), 0)

const lazy = assets.filter((f) => !html.includes(f)).map((f) => [f, gz(join(dist, 'assets', f))]).sort((a, b) => b[1] - a[1])
if (lazy.length) console.log(`Largest lazy chunk: ${lazy[0][0]} ${lazy[0][1].toFixed(1)} KB gzip`)
console.log(`JS gzip: initial ${initial.toFixed(1)} KB / ${INITIAL_BUDGET_KB} KB, total ${total.toFixed(1)} KB / ${TOTAL_BUDGET_KB} KB`)
const modelsDir = join(dist, 'models')
const models = readdirSync(modelsDir).filter((f) => f.endsWith('.glb'))
const modelsKb = models.reduce((kb, f) => kb + readFileSync(join(modelsDir, f)).length / 1024, 0)
console.log(`Car models: ${models.length} files, ${modelsKb.toFixed(1)} KB / ${MODELS_BUDGET_KB} KB`)
// The 3D world's download, worst case: every lazy chunk (gzip) plus the car models as they are (raw).
const lazyKb = lazy.reduce((kb, [, size]) => kb + size, 0)
const download3d = lazyKb + modelsKb
console.log(`3D download: ${download3d.toFixed(1)} KB / ${DOWNLOAD_3D_BUDGET_KB} KB (lazy JS ${lazyKb.toFixed(1)} gzip + models ${modelsKb.toFixed(1)} raw)`)
if (download3d > DOWNLOAD_3D_BUDGET_KB) {
  console.error('The 3D world downloads too much. Lazy-load less, or simplify the car models.')
  process.exit(1)
}
if (modelsKb > MODELS_BUDGET_KB) {
  console.error('Car models are over budget. Simplify scripts/build-car-models.ts and run npm run models.')
  process.exit(1)
}

if (initial > INITIAL_BUDGET_KB || total > TOTAL_BUDGET_KB) {
  console.error('Bundle budget exceeded. Lazy-load heavy code (see CLAUDE.md).')
  process.exit(1)
}
