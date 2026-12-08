import { expect, test } from '@playwright/test'
import { site } from '../src/content.ts'
import { pagePaths } from '../src/routes.ts'

test.describe('site-wide', () => {
  test('every page has the link-preview tags, and the preview image and icons are served', async ({ request }) => {
    for (const path of pagePaths) {
      // The raw HTML, as a link-preview bot sees it (no JavaScript).
      const html = await (await request.get(`.${path}`)).text()
      expect(html, path).toContain(`<meta property="og:image" content="${site.url}${site.image.src}" />`)
      expect(html, path).toContain('<meta name="twitter:card" content="summary_large_image" />')
      expect(html, path).toMatch(/<link rel="preload" href="[^"]+inter-latin-700-normal-[^"]+\.woff2" as="font"/)
      expect(html, path).not.toContain('cv.pdf')
    }
    for (const file of [site.image.src, 'apple-touch-icon.png', 'favicon.svg']) {
      const response = await request.get(`./${file}`)
      expect(response.status(), file).toBe(200)
    }
  })

  test('headings use Inter', async ({ page }) => {
    await page.goto('./cv')
    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await h1.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^Inter/)
    expect(await page.evaluate(() => document.fonts.check('700 16px Inter'))).toBe(true)
  })

  test('"Save the CV as PDF" in the footer opens the CV and its print dialog once', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as Window & { printed?: number }
      w.printed = 0
      window.print = () => {
        w.printed = (w.printed ?? 0) + 1
      }
    })
    await page.goto('./timeline')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Save the CV as PDF' }).click()
    await expect(page).toHaveURL(/\/about-me\/cv$/)
    await expect.poll(() => page.evaluate(() => (window as Window & { printed?: number }).printed)).toBe(1)
  })
})
