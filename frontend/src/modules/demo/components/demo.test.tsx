import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const DEMO_OWNER: AuthUser = buildUser({
  first_name: 'Besa',
  last_name: 'Kelmendi',
  email: 'owner@demo.shigjetademy.com',
  is_demo: true,
  memberships: [{ id: 'membership-demo', role: 'OWNER', permissions: [], organization: { id: 'org-demo', name: 'Prishtina Language Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } }],
})

const DEMO_READ_ONLY = { error: 'This is the demo school, so changes are switched off. Create your account to do this for your own school.', code: 'DEMO_READ_ONLY' }

describe('the live demo', () => {
  it('opens the demo school as the role the visitor picks, and says it is the demo', async () => {
    const opened: unknown[] = []
    server.use(
      http.post('*/api/auth/demo', async ({ request }) => {
        opened.push(await request.json())
        server.use(http.get('*/api/auth/me', () => HttpResponse.json({ data: DEMO_OWNER })))
        return HttpResponse.json({ data: { user: DEMO_OWNER, accessToken: 'demo-access', refreshToken: 'demo-refresh' } })
      }),
    )
    const { user } = renderRoute('/live-demo')

    await user.click(await screen.findByRole('button', { name: /School owner/ }))

    expect(await screen.findByText('You’re in the demo school as the owner. Look around freely: changes are switched off.')).toBeInTheDocument()
    expect(opened).toEqual([{ role: 'owner' }])
  })

  it('explains a refused change in a dialog that points to sign-up, instead of an error toast', async () => {
    signInAs(DEMO_OWNER)
    server.use(http.put('*/api/auth/me', () => HttpResponse.json(DEMO_READ_ONLY, { status: 403 })))
    const { user } = renderRoute('/dashboard/profile')

    const lastName = await screen.findByLabelText('Last name')
    await user.clear(lastName)
    await user.type(lastName, 'Krasniqi')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    const notice = await screen.findByRole('dialog', { name: 'This is the demo school' })
    expect(within(notice).getByRole('button', { name: /Create your account/ })).toBeInTheDocument()
    await user.click(within(notice).getByRole('button', { name: 'Keep exploring' }))
    expect(screen.queryByRole('dialog', { name: 'This is the demo school' })).not.toBeInTheDocument()
  })

  it('shows nothing about the demo to a real account', async () => {
    signInAs(buildUser({ memberships: DEMO_OWNER.memberships }))
    renderRoute('/dashboard/profile')

    await screen.findByLabelText('Last name')
    expect(screen.queryByText(/demo school/)).not.toBeInTheDocument()
  })
})
