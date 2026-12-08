import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

async function open(page: import('@playwright/test').Page, path: string) {
  await page.goto(path)
  // The app renders client-side: wait for it before using the keyboard.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

test('skip links appear on focus and lead to the CV and the main content', async ({ page }) => {
  // (Home starts with focus in the game, so start from another page.)
  await open(page, './timeline')
  await page.keyboard.press('Tab')
  const skipCv = page.getByRole('link', { name: 'Skip to CV' })
  await expect(skipCv).toBeFocused()
  await expect(skipCv).toBeInViewport()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()

  await open(page, './timeline')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/about-me\/cv$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('timeline details open in a modal dialog that keeps focus and closes with Esc', async ({ page }) => {
  await open(page, './timeline')
  const details = page.getByRole('button', { name: 'Details: Amdaris', exact: true })
  await details.focus()
  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: 'Amdaris' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { level: 3 })).toContainText('Senior Front End Developer')

  // Focus stays inside the dialog however far you tab. Chrome cycles between the modal dialog and the
  // browser UI (document.activeElement is <body> while focus is in the toolbar), never page content.
  let insideDialog = 0
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    const where = await page.evaluate(() => {
      const el = document.activeElement
      if (el?.closest('dialog')) return 'dialog'
      return el === document.body ? 'browser-ui' : 'page'
    })
    expect(where).not.toBe('page')
    if (where === 'dialog') insideDialog++
  }
  expect(insideDialog).toBeGreaterThan(0)

  const results = await new AxeBuilder({ page }).include('dialog').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(details).toBeFocused()
})

test('Home opens with focus in the game; the skip links are one Shift+Tab sequence away', async ({ page }) => {
  await open(page, './timeline')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  // Navigating back to Home also lands in the game, not on the h1.
  await expect(page.getByRole('application', { name: '3D road trip game' })).toBeFocused()
  // Shift+Tab leads back through the page to the skip links.
  const skip = page.getByRole('link', { name: 'Skip to main content' })
  for (let i = 0; i < 20 && !(await skip.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Shift+Tab')
  }
  await expect(skip).toBeFocused()
})

test('main navigation works and marks the current page', async ({ page }) => {
  await open(page, './')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.getByRole('link', { name: 'Career timeline' }).click()
  await expect(page).toHaveURL(/\/timeline$/)
  await expect(page).toHaveTitle(/^Career timeline · /)
  await expect(nav.getByRole('link', { name: 'Career timeline' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { level: 1, name: 'Career timeline' })).toBeFocused()
})
