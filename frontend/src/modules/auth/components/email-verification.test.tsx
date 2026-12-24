import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { buildUser } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const fillSignup = async (user: ReturnType<typeof renderRoute>['user']) => {
  await user.type(await screen.findByLabelText('First name'), 'Elsa')
  await user.type(screen.getByLabelText('Last name'), 'Halili')
  await user.type(screen.getByLabelText('Work email'), 'elsa@school.test')
  await user.type(screen.getByLabelText('Password'), 'password123')
  await user.type(screen.getByLabelText('Confirm password'), 'password123')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
}

describe('confirming a new account’s email', () => {
  it('asks the new owner to check their email after signing up, and can send the link again', async () => {
    const resent: unknown[] = []
    server.use(
      http.post('*/api/auth/register', () => HttpResponse.json({ data: { status: 'VERIFY_EMAIL', email: 'elsa@school.test' } }, { status: 201 })),
      http.post('*/api/auth/resend-verification', async ({ request }) => {
        resent.push(await request.json())
        return HttpResponse.json({ message: 'ok' })
      }),
    )
    const { user } = renderRoute('/signup')

    await fillSignup(user)

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(screen.getByText('elsa@school.test')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Resend verification email' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Sent. Check your inbox')
    expect(resent).toEqual([{ email: 'elsa@school.test' }])
  })

  it('shows the server’s refusal of a fake email under the email field', async () => {
    const message = 'This email address can’t receive mail. Check it for typos.'
    server.use(http.post('*/api/auth/register', () => HttpResponse.json({ error: 'Validation failed', details: { formErrors: [], fieldErrors: { email: [message] } } }, { status: 400 })))
    const { user } = renderRoute('/signup')

    await fillSignup(user)

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Check your email' })).not.toBeInTheDocument()
  })

  it('confirms the email from the link with a press, signs in and goes on to set up the school', async () => {
    const confirmed: unknown[] = []
    server.use(
      http.post('*/api/auth/verify-email', async ({ request }) => {
        confirmed.push(await request.json())
        return HttpResponse.json({ data: { user: buildUser({ memberships: [] }), accessToken: 'a', refreshToken: 'r' } })
      }),
    )
    const { user } = renderRoute('/verify-email?token=abc123')

    await user.click(await screen.findByRole('button', { name: 'Confirm my email' }))

    expect(await screen.findByRole('heading', { name: /set up|organization|school/i })).toBeInTheDocument()
    expect(confirmed).toEqual([{ token: 'abc123' }])
  })

  it('says when the link has expired and points to log in', async () => {
    server.use(http.post('*/api/auth/verify-email', () => HttpResponse.json({ error: 'This link has expired or was already used. Enter your email below to get a new one.', code: 'VERIFICATION_LINK_INVALID' }, { status: 400 })))
    const { user } = renderRoute('/verify-email?token=old')

    await user.click(await screen.findByRole('button', { name: 'Confirm my email' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This link has expired or was already used.')
    expect(screen.getByRole('link', { name: 'Go to log in' })).toHaveAttribute('href', '/login')
  })

  it('sends a new link from an expired one, to the email typed in', async () => {
    const resent: unknown[] = []
    server.use(
      http.post('*/api/auth/verify-email', () => HttpResponse.json({ error: 'This link has expired or was already used. Enter your email below to get a new one.', code: 'VERIFICATION_LINK_INVALID' }, { status: 400 })),
      http.post('*/api/auth/resend-verification', async ({ request }) => {
        resent.push(await request.json())
        return HttpResponse.json({ message: 'ok' })
      }),
    )
    const { user } = renderRoute('/verify-email?token=old')
    await user.click(await screen.findByRole('button', { name: 'Confirm my email' }))

    const form = await screen.findByRole('form', { name: 'Send a new link' })
    await user.click(within(form).getByRole('button', { name: 'Resend verification email' }))
    expect(await within(form).findByText('Enter an email address like name@school.org.')).toBeInTheDocument()
    expect(resent).toEqual([])

    await user.type(within(form).getByLabelText('Email'), ' Elsa@School.test ')
    await user.click(within(form).getByRole('button', { name: 'Resend verification email' }))

    expect(await within(form).findByRole('status')).toHaveTextContent('a new link is on its way. Older links no longer work.')
    expect(resent).toEqual([{ email: 'elsa@school.test' }])
  })

  it('offers a new link from an address that lost its token', async () => {
    renderRoute('/verify-email')

    expect(await screen.findByRole('heading', { name: 'This link is incomplete' })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Send a new link' })).toBeInTheDocument()
  })

  it('offers to send the link again when logging in before confirming', async () => {
    server.use(
      http.post('*/api/auth/login', () => HttpResponse.json({ error: 'Confirm your email first. Open the link we sent you, or send a new one.', code: 'EMAIL_NOT_VERIFIED' }, { status: 403 })),
      http.post('*/api/auth/resend-verification', () => HttpResponse.json({ message: 'ok' })),
    )
    const { user } = renderRoute('/login')

    await user.type(await screen.findByLabelText('Email'), 'elsa@school.test')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Confirm your email first.')
    await user.click(screen.getByRole('button', { name: 'Resend verification email' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Sent.')
  })
})

describe('signing up with a repeated password', () => {
  it('refuses passwords that don’t match and sends nothing', async () => {
    const registered: unknown[] = []
    server.use(
      http.post('*/api/auth/register', async ({ request }) => {
        registered.push(await request.json())
        return HttpResponse.json({ data: { status: 'VERIFY_EMAIL', email: 'elsa@school.test' } }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/signup')

    await user.type(await screen.findByLabelText('First name'), 'Elsa')
    await user.type(screen.getByLabelText('Last name'), 'Halili')
    await user.type(screen.getByLabelText('Work email'), 'elsa@school.test')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password124')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('The passwords don’t match.')).toBeInTheDocument()
    expect(registered).toEqual([])
  })
})
