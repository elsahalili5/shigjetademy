import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { buildUser } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const EXPIRED = { error: 'This link has expired or was already used. Ask for a new one below.', code: 'RESET_LINK_INVALID' }

describe('resetting a forgotten password', () => {
  it('links from log in to a page that sends a reset link to the email typed in', async () => {
    const asked: unknown[] = []
    server.use(
      http.post('*/api/auth/forgot-password', async ({ request }) => {
        asked.push(await request.json())
        return HttpResponse.json({ message: 'ok' })
      }),
    )
    const { user } = renderRoute('/login')

    await user.click(await screen.findByRole('link', { name: 'Forgot password?' }))
    expect(await screen.findByRole('heading', { name: 'Forgot your password?' })).toBeInTheDocument()

    const form = screen.getByRole('form', { name: 'Send a reset link' })
    await user.click(within(form).getByRole('button', { name: 'Send reset link' }))
    expect(await within(form).findByText('Enter an email address like name@school.org.')).toBeInTheDocument()
    expect(asked).toEqual([])

    await user.type(within(form).getByLabelText('Email'), ' Elsa@School.test ')
    await user.click(within(form).getByRole('button', { name: 'Send reset link' }))

    expect(await within(form).findByRole('status')).toHaveTextContent('If an account uses this email, a reset link is on its way.')
    expect(asked).toEqual([{ email: 'elsa@school.test' }])
  })

  it('sets the new password from the link and goes in signed in', async () => {
    const reset: unknown[] = []
    server.use(
      http.post('*/api/auth/reset-password', async ({ request }) => {
        reset.push(await request.json())
        return HttpResponse.json({ data: { user: buildUser({ memberships: [] }), accessToken: 'a', refreshToken: 'r' } })
      }),
    )
    const { router, user } = renderRoute('/reset-password?token=abc123')

    await user.type(await screen.findByLabelText('New password'), 'new-password-1')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password-1')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))

    await screen.findByRole('heading', { name: /set up|organization|school/i })
    expect(router.state.location.pathname).not.toBe('/reset-password')
    expect(reset).toEqual([{ token: 'abc123', password: 'new-password-1' }])
  })

  it('refuses passwords that don’t match and sends nothing', async () => {
    const reset: unknown[] = []
    server.use(
      http.post('*/api/auth/reset-password', async ({ request }) => {
        reset.push(await request.json())
        return HttpResponse.json({ data: {} })
      }),
    )
    const { user } = renderRoute('/reset-password?token=abc123')

    await user.type(await screen.findByLabelText('New password'), 'new-password-1')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password-2')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))

    expect(await screen.findByText('The passwords don’t match.')).toBeInTheDocument()
    expect(reset).toEqual([])
  })

  it('offers a new link when this one has expired', async () => {
    server.use(http.post('*/api/auth/reset-password', () => HttpResponse.json(EXPIRED, { status: 400 })))
    const { user } = renderRoute('/reset-password?token=old')

    await user.type(await screen.findByLabelText('New password'), 'new-password-1')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password-1')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))

    expect(await screen.findByRole('heading', { name: 'Get a new reset link' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('This link has expired or was already used.')
    expect(screen.getByRole('form', { name: 'Send a reset link' })).toBeInTheDocument()
  })

  it('offers a new link from an address that lost its token', async () => {
    renderRoute('/reset-password')

    expect(await screen.findByRole('heading', { name: 'This link is incomplete' })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Send a reset link' })).toBeInTheDocument()
  })
})
