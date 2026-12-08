/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contact, profile, site } from '../content.ts'
import { headTags, noscriptText } from './siteHead.ts'

/** Width and height of a PNG, from its IHDR chunk. */
function pngSize(file: string) {
  const png = readFileSync(join(process.cwd(), 'public', file))
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

describe('the head of every page (link previews)', () => {
  const tags = headTags('/about-me/')

  it('has the title, description and Open Graph / Twitter tags, with an absolute image URL', () => {
    expect(tags).toContain(`<title>${profile.name}: About me</title>`)
    expect(tags).toContain('<meta property="og:type" content="profile" />')
    expect(tags).toContain(`<meta property="og:image" content="${site.url}og-image.png" />`)
    expect(tags).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(tags).toContain('href="/about-me/favicon.svg"')
    expect(tags).toContain('href="/about-me/apple-touch-icon.png"')
    expect(site.url).toMatch(/^https:\/\/.+\/$/)
  })

  it('escapes the text and never includes the email address', () => {
    expect(tags).not.toMatch(/content="[^"]*[<>][^"]*"/)
    expect(tags).toContain('React &amp; TypeScript')
    expect(tags + noscriptText()).not.toContain(contact.email.user)
  })

  it('points visitors without JavaScript to LinkedIn (there is no PDF file)', () => {
    expect(noscriptText()).toContain(`href="${contact.linkedin}"`)
    expect(noscriptText()).not.toContain('.pdf')
  })

  it('has the preview image and the home-screen icon at their sizes (npm run og)', () => {
    expect(pngSize(site.image.src)).toEqual([site.image.width, site.image.height])
    expect(pngSize('apple-touch-icon.png')).toEqual([180, 180])
  })
})
