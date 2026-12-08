// The <head> tags and <noscript> text of index.html, made from content.ts at build time (see the sitePages plugin in
// vite.config.ts), so the page's name, description and links live only in content.ts.
import { contact, profile, site } from '../content.ts'

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const meta = (attr: 'name' | 'property', key: string, value: string | number) =>
  `<meta ${attr}="${key}" content="${escape(String(value))}" />`

/** Description, icons, Open Graph and Twitter tags. `base` is the site's path, e.g. "/about-me/". */
export function headTags(base: string): string {
  const image = `${site.url}${site.image.src}`
  return [
    `<title>${escape(site.title)}</title>`,
    meta('name', 'description', site.description),
    `<link rel="icon" type="image/svg+xml" href="${base}favicon.svg" />`,
    `<link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />`,
    meta('property', 'og:type', 'profile'),
    meta('property', 'og:site_name', profile.name),
    meta('property', 'og:title', site.title),
    meta('property', 'og:description', site.description),
    meta('property', 'og:url', site.url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', site.image.width),
    meta('property', 'og:image:height', site.image.height),
    meta('property', 'og:image:alt', site.image.alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', site.title),
    meta('name', 'twitter:description', site.description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', site.image.alt),
  ].join('\n    ')
}

/** What visitors without JavaScript see. */
export function noscriptText(): string {
  return `This site needs JavaScript for the interactive parts. You can find ${escape(profile.name)} on <a href="${escape(contact.linkedin)}">LinkedIn</a>.`
}
