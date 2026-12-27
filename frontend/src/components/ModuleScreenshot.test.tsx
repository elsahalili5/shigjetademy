import { act, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setLocale } from '#/lib/i18n'
import { renderRoute } from '#/test/render-route'

describe('a module page’s screenshot', () => {
  it('shows the module’s real dashboard page', async () => {
    renderRoute('/platform/attendance')

    expect((await screen.findByRole('img', { name: /^Attendance in the Shigjetademy dashboard/ })).getAttribute('src')).toContain('attendance-en')
  })

  it('shows the Albanian capture to Albanian readers, with a phone-sized one for small screens', async () => {
    act(() => setLocale('sq'))
    renderRoute('/platform/grades')

    const screenshot = await screen.findByRole('img', { name: /në panelin e Shigjetademy/ })
    expect(screenshot.getAttribute('src')).toContain('grades-sq')
    expect(screenshot.previousElementSibling?.getAttribute('srcset')).toContain('grades-sq-phone')
  })

  it('isn’t on the platform overview, which leads to the live demo instead', async () => {
    renderRoute('/platform')

    expect(await screen.findByRole('link', { name: /Open the live demo/ })).toHaveAttribute('href', '/live-demo')
    expect(screen.queryByRole('img', { name: /in the Shigjetademy dashboard/ })).not.toBeInTheDocument()
  })
})
