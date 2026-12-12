// Fails the build when a download tier grows past its budget (see "Performance" in docs/website-plan.md):
//   1. first paint: the JS index.html loads;
//   2. playable 3D: the lazy JS the world needs before you can play (the simple cars need no download);
//   3. full 3D: playable 3D plus the detailed car models, which load afterwards while you play;
// and, apart from the 3D, the chat: its lazy chunk (with the AI SDK), loaded when the chat first opens.
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const INITIAL_BUDGET_KB = 150 // 1. gzip, scripts referenced by index.html
const PLAYABLE_3D_BUDGET_KB = 1500 // 2. gzip, every lazy JS chunk
const FULL_3D_BUDGET_KB = 2500 // 3. lazy JS (gzip) + car models (raw: GitHub Pages may not compress .glb)
const MODELS_BUDGET_KB = 1000 // raw, all detailed car .glb files together
const CHAT_BUDGET_KB = 100 // gzip, the chat's lazy chunks (named Chat*)
const FONTS_BUDGET_KB = 100 // raw, the heading fonts (woff2, already compressed)
const SPEECH_BUDGET_KB = 1000 // raw, the recorded spoken lines (mp3), played only with Sound on
const EFFECTS_BUDGET_KB = 1000 // raw, the recorded effects (fx-*.mp3): the car, day and night, the construction site

const dist = 'dist'
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const gz = (file) => gzipSync(readFileSync(file)).length / 1024
const assets = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.js'))

const initial = assets.filter((f) => html.includes(f)).reduce((kb, f) => kb + gz(join(dist, 'assets', f)), 0)

const isChat = (f) => f.startsWith('Chat')
const chatKb = assets.filter((f) => !html.includes(f) && isChat(f)).reduce((kb, f) => kb + gz(join(dist, 'assets', f)), 0)
const lazy = assets
  .filter((f) => !html.includes(f) && !isChat(f))
  .map((f) => [f, gz(join(dist, 'assets', f))])
  .sort((a, b) => b[1] - a[1])
if (lazy.length) console.log(`Largest lazy chunk: ${lazy[0][0]} ${lazy[0][1].toFixed(1)} KB gzip`)
console.log(`First paint: ${initial.toFixed(1)} KB / ${INITIAL_BUDGET_KB} KB gzip`)
const modelsDir = join(dist, 'models')
const models = readdirSync(modelsDir).filter((f) => f.endsWith('.glb'))
const modelsKb = models.reduce((kb, f) => kb + readFileSync(join(modelsDir, f)).length / 1024, 0)
console.log(`Car models: ${models.length} files, ${modelsKb.toFixed(1)} KB / ${MODELS_BUDGET_KB} KB`)
const lazyKb = lazy.reduce((kb, [, size]) => kb + size, 0)
const full3d = lazyKb + modelsKb
console.log(`Playable 3D: ${lazyKb.toFixed(1)} KB / ${PLAYABLE_3D_BUDGET_KB} KB gzip`)
console.log(`Full 3D: ${full3d.toFixed(1)} KB / ${FULL_3D_BUDGET_KB} KB (+ detailed models ${modelsKb.toFixed(1)} KB raw, loaded later)`)
console.log(`Chat: ${chatKb.toFixed(1)} KB / ${CHAT_BUDGET_KB} KB gzip (loaded when the chat first opens)`)
const fonts = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.woff2'))
const fontsKb = fonts.reduce((kb, f) => kb + readFileSync(join(dist, 'assets', f)).length / 1024, 0)
// Recorded sound: the effects (fx-…) and the spoken lines (the rest).
const mp3s = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.mp3'))
const effectFiles = mp3s.filter((f) => f.startsWith('fx-'))
const effectsKb = effectFiles.reduce((kb, f) => kb + readFileSync(join(dist, 'assets', f)).length / 1024, 0)
console.log(`Sound effects: ${effectFiles.length} mp3, ${effectsKb.toFixed(1)} KB / ${EFFECTS_BUDGET_KB} KB`)
if (effectsKb > EFFECTS_BUDGET_KB) {
  console.error('The sound effects are too big. Make the loops shorter or the bit rate lower in scripts/build-sounds.mjs.')
  process.exit(1)
}
const speechFiles = mp3s.filter((f) => !f.startsWith('fx-'))
const speechKb = speechFiles.reduce((kb, f) => kb + readFileSync(join(dist, 'assets', f)).length / 1024, 0)
console.log(`Speech files: ${speechFiles.length} mp3, ${speechKb.toFixed(1)} KB / ${SPEECH_BUDGET_KB} KB`)
if (speechKb > SPEECH_BUDGET_KB) {
  console.error('The spoken lines are too big. Keep them short; npm run sounds makes them mono, 48 kbps.')
  process.exit(1)
}
console.log(`Heading fonts: ${fonts.length} woff2, ${fontsKb.toFixed(1)} KB / ${FONTS_BUDGET_KB} KB`)
if (fontsKb > FONTS_BUDGET_KB) {
  console.error('The heading fonts are too big. Keep to latin woff2, two weights.')
  process.exit(1)
}
if (chatKb === 0) {
  console.error('No Chat* chunk found: the chat must stay lazy (React.lazy in ChatDialog.tsx).')
  process.exit(1)
}
if (chatKb > CHAT_BUDGET_KB) {
  console.error('The chat downloads too much. Keep the AI SDK in its lazy chunk.')
  process.exit(1)
}
if (lazyKb > PLAYABLE_3D_BUDGET_KB) {
  console.error('The 3D world needs too much before it is playable. Lazy-load more of it.')
  process.exit(1)
}
if (full3d > FULL_3D_BUDGET_KB) {
  console.error('The 3D world downloads too much in total. Simplify the car models.')
  process.exit(1)
}
if (modelsKb > MODELS_BUDGET_KB) {
  console.error('Car models are over budget. Simplify scripts/build-car-models.ts and run npm run models.')
  process.exit(1)
}

if (initial > INITIAL_BUDGET_KB) {
  console.error('Bundle budget exceeded. Lazy-load heavy code (see CLAUDE.md).')
  process.exit(1)
}
