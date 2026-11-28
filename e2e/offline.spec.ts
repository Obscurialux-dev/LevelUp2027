import { expect, test } from '@playwright/test'

test('offline: load, register SW, check in and reload without network', async ({
  page,
  context,
}) => {
  await page.goto('/today')

  // Seed one habit while online (the SW installs on this first visit).
  await page.getByRole('button', { name: 'Tambah Kebiasaan Baru' }).click()
  await page.getByLabel('1. Nama Kebiasaan *').fill('Lari offline')
  await page.getByRole('button', { name: 'Simpan Target Kebiasaan' }).click()
  await expect(page.getByText('Lari offline', { exact: true })).toBeVisible()

  // First load does not control the page yet; reload so the SW takes over.
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.evaluate(() => navigator.serviceWorker.ready)
  const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null)
  expect(controlled).toBe(true)

  // The web manifest must be valid JSON with the app identity.
  const manifest = await page.evaluate(async () => {
    const response = await fetch('/manifest.webmanifest')
    const json = (await response.json()) as { name?: string; short_name?: string }
    return json
  })
  expect(manifest.name).toBe('LevelUp 2027')
  expect(manifest.short_name).toBe('LevelUp')

  // Cut the network: the precached shell must still boot.
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Tambah Kebiasaan Baru' })).toBeVisible({
    timeout: 15_000,
  })

  // Check in while offline and reload again: the check-in persists.
  await page.getByRole('button', { name: 'Lari offline: Tandai selesai' }).click()
  await expect(page.getByRole('button', { name: 'Lari offline: Batalkan selesai' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: 'Lari offline: Batalkan selesai' })).toBeVisible()

  await context.setOffline(false)
})
