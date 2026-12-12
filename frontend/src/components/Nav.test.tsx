import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { buildUser, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const siteHeader = async () => within(await screen.findByRole('banner'))

describe('site nav', () => {
  it('offers Log in and Get started to a visitor', async () => {
    renderRoute('/home')

    const header = await siteHeader()
    expect(await header.findByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(header.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/contact')
    expect(header.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument()
  })

  it('offers Log out and the dashboard once signed in, and logging out brings Log in back', async () => {
    signInAs(buildUser())
    server.use(http.post('*/api/auth/logout', () => HttpResponse.json({ data: null })))
    const { user } = renderRoute('/home')

    const header = await siteHeader()
    expect(await header.findByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard')
    expect(header.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument()

    await user.click(header.getByRole('button', { name: 'Log out' }))

    expect(await header.findByRole('link', { name: 'Log in' })).toBeInTheDocument()
  })
})
