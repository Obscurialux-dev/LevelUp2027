import { expect, test } from '@playwright/test'

test('coach sync week 1 creates the marathon run habit on Today', async ({ page }) => {
  await page.goto('/coach')

  await expect(page.getByRole('heading', { name: /Coach Lari: Nol → Full Marathon/ })).toBeVisible()
  await expect(page.getByText('Minggu 1 dari 24')).toBeVisible()

  // Today (2026-11-xx preview window) is before/at week 1 of the default plan.
  await page.getByRole('button', { name: /Sinkronkan Jadwal Lari Mgg 1 ke Habit/ }).click()
  await expect(page.getByText('Jadwal lari Minggu 1 ditambahkan ke Habit Pagi! 🏃')).toBeVisible()

  // Today (Saturday) is not a week-1 run day (Tue/Thu/Sun), so verify the
  // canonical habit exists via the per-habit stats breakdown instead.
  await page.getByRole('link', { name: 'Statistik' }).click()
  await expect(page.getByText('Lari Plan Mgg 1', { exact: false }).first()).toBeVisible()
})
