import { expect, test } from '@playwright/test'
import { fixtureSession } from './demo.ts'

test('credits are mobile-only, read on demand and leave desktop dock untouched', async ({ page, isMobile }) => {
  let requests = 0
  await page.route('**/query-credits**', async route => {
    requests++
    await route.fulfill({ json: { views: { example: { name: 'Fixture provider', kind: 'usage', ok: true,
      usage: { weekly: { percent: 67, resetsAt: '2027-04-05T00:00:00Z' } } } } } })
  })
  await fixtureSession(page)
  await page.evaluate(() => {
    const dock = document.createElement('div')
    dock.dataset.dshqbDock = ''
    dock.textContent = 'Mock desktop quota'
    document.body.append(dock)
  })
  const button = page.locator('[data-mobile-workbench="credits"]')
  const dock = page.getByText('Mock desktop quota')
  if (!isMobile) {
    await expect(button).toHaveCount(0)
    await expect(dock).toBeVisible()
    return
  }
  await expect(dock).toBeHidden()
  await expect(button).toBeVisible()
  expect(requests).toBe(0)
  await button.click()
  const panel = page.locator('[data-workbench-credits]')
  await expect(panel).toContainText('Fixture provider')
  await expect(panel).toContainText('67%')
  await expect(panel).toContainText('33%')
  await expect(panel).toContainText('2027')
  expect(requests).toBe(1)
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(button).toBeFocused()
})
