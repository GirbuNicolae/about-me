import { test as base } from '@playwright/test'

export { expect, type Page } from '@playwright/test'

/**
 * Every test starts as if the "turn the sound on" dialog had been answered this visit (it is modal, so it would sit
 * in front of the game). A test that checks the dialog sets `askSound: true`.
 */
export const test = base.extend<{ askSound: boolean }>({
  askSound: [false, { option: true }],
  page: async ({ page, askSound }, provide) => {
    if (!askSound) await page.addInitScript(() => sessionStorage.setItem('sound-asked', '1'))
    await provide(page)
  },
})
