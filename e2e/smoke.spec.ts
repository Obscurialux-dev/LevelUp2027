import { expect, test } from '@playwright/test'

test('shell loads, navigates, and toggles theme', async ({ page }) => {
  await page.goto('/today')

  await expect(page.getByRole('heading', { name: 'Bangun momentum hari ini' })).toBeVisible()
  await expect(page).toHaveURL(/\/today$/)

  await page.getByRole('link', { name: 'Coach' }).click()
  await expect(page).toHaveURL(/\/coach$/)
  await expect(page.getByRole('heading', { name: 'Coach Lari: Nol → Full Marathon' })).toBeVisible()

  const html = page.locator('html')
  await expect(html).toHaveClass(/dark/)

  await page.getByRole('button', { name: 'Ganti ke tema terang' }).click()
  await expect(html).not.toHaveClass(/dark/)
  await expect(page.getByRole('button', { name: 'Ganti ke tema gelap' })).toBeVisible()
})
