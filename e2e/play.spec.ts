import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

type Vec3 = [number, number, number]
const player = (page: Page) => page.evaluate(() => window.__aboutMeGame?.player() as Vec3 | undefined)
const grounded = (page: Page) => page.evaluate(() => window.__aboutMeGame?.grounded() ?? false)

async function openGame(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('./play')
  await page.getByRole('button', { name: 'Start the road trip' }).click()
  const area = page.getByRole('application', { name: '3D road trip game' })
  await expect(area).toBeFocused()
  await expect(area.locator('canvas')).toBeVisible({ timeout: 20_000 })
  // Wait until physics has settled the player on the first island.
  await expect.poll(() => grounded(page), { timeout: 15_000 }).toBe(true)
  return { area, errors }
}

test.describe('3D road trip', () => {
  // Software WebGL is CPU-heavy: run these one at a time so frames stay smooth.
  test.describe.configure({ mode: 'serial' })
  test.skip(({ isMobile }) => isMobile, 'Touch controls arrive in step 8')

  test('loads the world in an aria-hidden canvas without errors', async ({ page }) => {
    const { area, errors } = await openGame(page)
    await expect(area.locator('canvas')).toHaveAttribute('aria-hidden', 'true')
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
    expect(errors).toEqual([])
  })

  test('walks along the road with the arrow keys once the game has focus', async ({ page }) => {
    const { area } = await openGame(page)
    const start = (await player(page))!

    // Without focus, keys do nothing to the game.
    await page.getByRole('heading', { level: 1 }).click()
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(400)
    await page.keyboard.up('ArrowRight')
    expect((await player(page))![0]).toBeCloseTo(start[0], 0)

    await area.focus()
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(700)
    await page.keyboard.up('ArrowRight')
    await expect.poll(async () => (await player(page))![0]).toBeGreaterThan(start[0] + 2)
    // The arrow key moved the player, not the page.
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)
  })

  test('jumps with Space and lands again', async ({ page }) => {
    const { area } = await openGame(page)
    await area.focus()
    const before = (await player(page))![1]
    await page.keyboard.press('Space')
    await expect.poll(async () => (await player(page))![1], { timeout: 2000 }).toBeGreaterThan(before + 0.5)
    await expect.poll(() => grounded(page), { timeout: 3000 }).toBe(true)
  })

  test('respawns on the island after falling off', async ({ page }) => {
    const { area } = await openGame(page)
    await area.focus()
    // Walk off the near edge of the island, towards the camera.
    await page.keyboard.down('ArrowDown')
    await expect.poll(() => page.evaluate(() => window.__aboutMeGame?.respawns() ?? 0), { timeout: 8000 }).toBeGreaterThan(0)
    await page.keyboard.up('ArrowDown')
    await expect.poll(() => grounded(page), { timeout: 5000 }).toBe(true)
  })
})

test('shows the timeline and CV instead when WebGL is unavailable', async ({ page }) => {
  // Simulate a browser without WebGL.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('./play')
  await expect(page.getByRole('heading', { name: "3D isn't available on this device or browser." })).toBeVisible()
  await expect(page.getByRole('application')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'View the career timeline' })).toBeVisible()
})
