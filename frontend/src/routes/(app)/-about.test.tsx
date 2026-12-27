import { act, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setLocale } from '#/lib/i18n'
import { renderRoute } from '#/test/render-route'

describe('the About page', () => {
  it('tells why Shigjetademy exists and who makes it, with ways to reach them', async () => {
    renderRoute('/about')

    expect(await screen.findByRole('heading', { level: 1, name: /Built for schools that still run on paper/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Why we built it' })).toBeInTheDocument()
    const who = within(screen.getByRole('region', { name: 'Who we are' }))
    expect(who.getByText('Shigjeta LLC')).toBeInTheDocument()
    expect(who.getByText('Kaçanik, Kosovo')).toBeInTheDocument()
    expect(who.getByRole('link', { name: '+383 43 522 996' })).toHaveAttribute('href', 'tel:+38343522996')
    expect(who.getByRole('link', { name: 'Open the live demo' })).toHaveAttribute('href', '/live-demo')
  })

  it('is in Albanian for Albanian readers', async () => {
    act(() => setLocale('sq'))
    renderRoute('/about')

    expect(await screen.findByRole('heading', { name: 'Pse e ndërtuam' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Kush jemi' })).getByText('Kaçanik, Kosovë')).toBeInTheDocument()
  })

  it('is linked from the footer', async () => {
    renderRoute('/about')

    expect(within(await screen.findByRole('navigation', { name: 'Company' })).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
  })
})
