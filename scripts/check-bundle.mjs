// Fails the build if the JavaScript loaded on first paint grows past the budget.
// The 3D world is lazy-loaded in its own chunk and has a separate, larger budget.
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const INITIAL_BUDGET_KB = 150 // gzip, scripts referenced by index.html
const TOTAL_BUDGET_KB = 1500 // gzip, every JS chunk (3D scene budget from the plan)

const dist = 'dist'
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const gz = (file) => gzipSync(readFileSync(file)).length / 1024
const assets = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.js'))

const initial = assets.filter((f) => html.includes(f)).reduce((kb, f) => kb + gz(join(dist, 'assets', f)), 0)
const total = assets.reduce((kb, f) => kb + gz(join(dist, 'assets', f)), 0)

const lazy = assets.filter((f) => !html.includes(f)).map((f) => [f, gz(join(dist, 'assets', f))]).sort((a, b) => b[1] - a[1])
if (lazy.length) console.log(`Largest lazy chunk: ${lazy[0][0]} ${lazy[0][1].toFixed(1)} KB gzip`)
console.log(`JS gzip: initial ${initial.toFixed(1)} KB / ${INITIAL_BUDGET_KB} KB, total ${total.toFixed(1)} KB / ${TOTAL_BUDGET_KB} KB`)
if (initial > INITIAL_BUDGET_KB || total > TOTAL_BUDGET_KB) {
  console.error('Bundle budget exceeded. Lazy-load heavy code (see CLAUDE.md).')
  process.exit(1)
}
