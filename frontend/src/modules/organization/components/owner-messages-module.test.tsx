import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ClientOrganization, SentOwnerMessage } from '@shigjetademy/shared/organization'
import { buildUser, PLATFORM_ADMIN_ROLES, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const OXFORD: ClientOrganization = {
  id: 'org-1',
  name: 'Oxford Academy',
  type: 'ACADEMY',
  sector: 'PRIVATE',
  country: 'XK',
  status: 'ACTIVE',
  created_at: '2026-10-01T09:00:00.000Z',
  owner: { id: 'u-1', first_name: 'Arben', last_name: 'Krasniqi', email: 'owner@oxford.test' },
  member_counts: { OWNER: 1, ADMIN: 0, LECTURER: 0, STUDENT: 0, GUARDIAN: 0 },
}

const SENT: SentOwnerMessage = { id: 'log-1', subject: 'Welcome aboard', sent_at: '2026-12-20T10:00:00.000Z', organization: { id: 'org-1', name: 'Oxford Academy' }, owner: { name: 'Arben Krasniqi', email: 'owner@oxford.test' }, sent_by: 'Dafina Berisha' }

describe('the platform admin’s Messages', () => {
  it('is in the sidebar, lists what was sent, and writes to the owner of the school picked', async () => {
    signInAs(buildUser({ user_roles: PLATFORM_ADMIN_ROLES }))
    const posted: unknown[] = []
    server.use(
      http.get('*/api/organizations', () => HttpResponse.json({ data: [OXFORD] })),
      http.get('*/api/organizations/owner-messages', () => HttpResponse.json({ data: [SENT] })),
      http.post('*/api/organizations/org-1/owner-message', async ({ request }) => {
        posted.push(await request.json())
        return HttpResponse.json({ data: { sent_to: { name: 'Arben Krasniqi', email: 'owner@oxford.test' } } }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/dashboard')

    await user.click(within(await screen.findByRole('navigation', { name: 'Modules' })).getByRole('link', { name: 'Messages' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
    expect(within(await screen.findByRole('list', { name: 'Sent messages' })).getByText('Welcome aboard')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(await screen.findByText('Choose a school.')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('School'), 'org-1')
    expect(screen.getByText('To Arben Krasniqi (owner@oxford.test)')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Subject'), 'Your payment setup')
    await user.type(screen.getByLabelText('Message'), 'We need one more document.')
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText('Message sent to Arben Krasniqi.')).toBeInTheDocument()
    expect(posted).toEqual([{ subject: 'Your payment setup', message: 'We need one more document.' }])
  })
})
