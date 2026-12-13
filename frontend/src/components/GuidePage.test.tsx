import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '#/test/render-route'

describe('guide page', () => {
  it('shows the setup steps in order with a contents list that links to each', async () => {
    renderRoute('/guide')

    expect(await screen.findByRole('heading', { level: 1, name: /Set up Shigjetademy/ })).toBeInTheDocument()
    const steps = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(steps.slice(0, 3)).toEqual(['1Create your account', '2Set up your organization', '3Add your team'])
    const contents = within(screen.getByRole('navigation', { name: 'On this page' }))
    expect(contents.getByRole('link', { name: /Collect fees/ })).toHaveAttribute('href', '#payments')
  })

  it('is linked from the site footer', async () => {
    renderRoute('/home')

    expect(await screen.findByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/guide')
  })
})
