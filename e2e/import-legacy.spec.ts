import { expect, test } from '@playwright/test'
import { legacyFixture } from './fixtures'

test('import legacy MVP JSON from Settings and see habits on Today', async ({ page }) => {
  await page.goto('/settings')

  await page.getByLabel(/Tempel JSON MVP/).fill(legacyFixture())
  await page.getByRole('button', { name: 'Pratinjau' }).click()
  await expect(page.getByText('2 kebiasaan • 2 log • 0 jurnal • 0 gerbang')).toBeVisible()

  await page.getByRole('button', { name: 'Impor Sekarang' }).click()
  await expect(page.getByText('Impor selesai: 2 kebiasaan, 2 log!')).toBeVisible()

  // The imported state is visible on Today: the marathon habit carries its
  // kind and the bare-string 'done' log already marks the counter complete.
  await page.getByRole('link', { name: 'Hari Ini', exact: true }).click()
  await expect(page.getByText('Minum air', { exact: true })).toBeVisible()
  await expect(page.getByText('Lari pagi', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lari pagi: Batalkan selesai' })).toBeVisible()
})
