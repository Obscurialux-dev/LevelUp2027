import { expect, test } from '@playwright/test'

test('create habit, check in, reload — state persists', async ({ page }) => {
  await page.goto('/today')

  // Create a habit via the FAB + sheet.
  await page.getByRole('button', { name: 'Tambah Kebiasaan Baru' }).click()
  await page.getByLabel('1. Nama Kebiasaan *').fill('Lari pagi')
  await page.getByRole('button', { name: 'Simpan Target Kebiasaan' }).click()

  const habitName = page.getByText('Lari pagi', { exact: true }).first()
  await expect(habitName).toBeVisible()

  // Check it in through the primary tap button.
  await page.getByRole('button', { name: 'Lari pagi: Tandai selesai' }).click()
  await expect(page.getByRole('button', { name: 'Lari pagi: Batalkan selesai' })).toBeVisible()

  // Reload: the habit and its done state must survive.
  await page.reload()
  await expect(page.getByText('Lari pagi', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lari pagi: Batalkan selesai' })).toBeVisible()
})
