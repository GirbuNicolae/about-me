import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { chatFaq } from '../src/content.ts'

const title = /^Ask about /

function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

async function openFromHeader(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Ask me' }).click()
  const dialog = page.getByRole('dialog', { name: title })
  await expect(dialog.getByLabel('Your question')).toBeFocused()
  return dialog
}

const announced = (page: Page) => page.getByRole('dialog', { name: title }).locator('[aria-live="polite"]')

test.describe('the chat (preview answers)', () => {
  test('works with the keyboard alone: Tab to Ask me, ask, hear the answer, Esc returns focus', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('cv')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const ask = page.getByRole('banner').getByRole('button', { name: 'Ask me' })
    for (let i = 0; i < 12 && !(await ask.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab')
    await expect(ask).toBeFocused()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: title })
    await expect(dialog.getByText(/answers are pre-written/)).toBeVisible()
    await expect(dialog.getByLabel('Your question')).toBeFocused()
    await page.keyboard.type('Where is he based?')
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('list', { name: 'Conversation' })).toContainText('Where is he based?')
    await expect(announced(page)).toContainText('Brussels, Belgium')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(ask).toBeFocused()
    expect(errors).toEqual([])
  })

  test('answers a suggested question, streaming it, and can be stopped', async ({ page }) => {
    await page.goto('timeline')
    const dialog = await openFromHeader(page)
    await dialog.getByRole('button', { name: 'Has he led teams?' }).click()
    await expect(announced(page)).toContainText('Amdaris')
    const answer = (await announced(page).textContent()) ?? ''
    // Ask another one and stop it part-way.
    // The suggestions are folded away after the first question.
    await dialog.getByText('More questions').click()
    await dialog.getByRole('button', { name: 'What is his tech stack?' }).click()
    await dialog.getByRole('button', { name: 'Stop' }).click()
    await expect(dialog.getByRole('button', { name: 'Stop' })).toBeHidden()
    expect(answer.length).toBeGreaterThan(50)
    await expect(dialog.getByRole('list', { name: 'Conversation' }).getByRole('listitem')).toHaveCount(4)
  })

  test('has zero axe violations when open, in light and dark mode', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      await page.goto('cv')
      const dialog = await openFromHeader(page)
      await dialog.getByRole('button', { name: chatFaq[1].question }).click()
      await expect(announced(page)).toContainText(chatFaq[1].answer.slice(0, 20))
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
      expect(results.violations.map((v) => `${colorScheme} ${v.id}: ${v.help}`)).toEqual([])
    }
  })

  test('fits a 320px screen without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('cv')
    const dialog = await openFromHeader(page)
    await dialog.getByRole('button', { name: chatFaq[0].question }).click()
    await expect(announced(page)).not.toBeEmpty()
    const overflow = await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const box = (await dialog.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
  })
})
