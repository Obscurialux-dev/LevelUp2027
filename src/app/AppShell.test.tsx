import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ThemeProvider } from './providers/ThemeProvider'
import { routes } from './routes'

function renderApp(initialEntry = '/today') {
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] })
  const user = userEvent.setup()

  render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  )

  return { router, user }
}

describe('app shell', () => {
  it('redirects the root route to today', async () => {
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Tambah Kebiasaan Baru' })).toBeVisible()
  })

  it('navigates between all four primary tabs', async () => {
    const { user } = renderApp()

    await user.click(screen.getByRole('link', { name: 'Coach' }))
    // Coach/Stats/Journal are lazy-loaded; the heading arrives with the chunk.
    expect(
      await screen.findByRole('heading', { name: 'Coach Lari: Nol → Full Marathon' }),
    ).toBeVisible()

    await user.click(screen.getByRole('link', { name: 'Statistik' }))
    expect(await screen.findByRole('heading', { name: 'Statistik & Konsistensi' })).toBeVisible()

    await user.click(screen.getByRole('link', { name: 'Jurnal' }))
    expect(await screen.findByRole('heading', { name: 'Catatan & Evaluasi Diri' })).toBeVisible()

    await user.click(screen.getByRole('link', { name: 'Hari Ini' }))
    expect(screen.getByRole('button', { name: 'Tambah Kebiasaan Baru' })).toBeVisible()
  })

  it('toggles the theme and persists the preference', async () => {
    const { user } = renderApp()

    expect(document.documentElement).toHaveClass('dark')
    expect(screen.getByRole('button', { name: 'Ganti ke tema terang' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Ganti ke tema terang' }))

    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem('levelup.theme')).toBe('light')
    expect(screen.getByRole('button', { name: 'Ganti ke tema gelap' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Ganti ke tema gelap' }))
    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem('levelup.theme')).toBe('dark')
  })

  it('opens settings from the header', async () => {
    const { user } = renderApp()

    await user.click(screen.getByRole('link', { name: 'Pengaturan Aplikasi' }))

    expect(screen.getByRole('heading', { name: 'Pengaturan & Preferensi' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Kembali ke Hari Ini' })).toBeVisible()
  })
})
