// GitHub Pages only serves real files. Without this, /about-me/cv would be answered by 404.html with
// an HTTP 404 status (bad for search engines and link previews). Write dist/<route>/index.html for
// every page, plus 404.html for unknown URLs.
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pagePaths } from '../src/routes.ts'

const index = join('dist', 'index.html')
for (const path of pagePaths) {
  if (path === '/') continue
  const dir = join('dist', path)
  mkdirSync(dir, { recursive: true })
  copyFileSync(index, join(dir, 'index.html'))
}
copyFileSync(index, join('dist', '404.html'))
console.log(`Static entries: ${pagePaths.join(', ')} + 404.html`)
