import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { buildUser, DEFAULT_SETTINGS } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

describe('the Solutions page', () => {
  it('has a card for each kind of organization, linking to the modules it uses most', async () => {
    renderRoute('/solutions')

    const types = within(await screen.findByRole('region', { name: 'Built for how you teach.' }))
    expect(types.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Schools', 'Academies', 'Training centres', 'Independent educators'])
    expect(types.getAllByRole('link', { name: 'Academic periods' })[0]).toHaveAttribute('href', '/platform/academic-periods')
  })

  it('lists every module, grouped like the dashboard sidebar', async () => {
    renderRoute('/solutions')

    const index = within(await screen.findByRole('region', { name: '18 modules, one record.' }))
    expect(index.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Organization', 'Academic management', 'Learning', 'Finance'])
    expect(index.getAllByRole('link')).toHaveLength(18)
  })

  it('opens the live demo straight in the role of the day the visitor is reading', async () => {
    const opened: unknown[] = []
    const lecturer = buildUser({
      is_demo: true,
      memberships: [{ id: 'membership-demo', role: 'LECTURER', permissions: [], organization: { id: 'org-demo', name: 'Prishtina Language Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } }],
    })
    server.use(
      http.post('*/api/auth/demo', async ({ request }) => {
        opened.push(await request.json())
        server.use(http.get('*/api/auth/me', () => HttpResponse.json({ data: lecturer })))
        return HttpResponse.json({ data: { user: lecturer, accessToken: 'demo-access', refreshToken: 'demo-refresh' } })
      }),
    )
    const { user } = renderRoute('/solutions')

    await user.click(await screen.findByRole('button', { name: 'Try it as a teacher' }))

    expect(await screen.findByText(/You’re in the demo school as a lecturer/)).toBeInTheDocument()
    expect(opened).toEqual([{ role: 'lecturer' }])
  })

  it('tells parents about absences, not presence', async () => {
    renderRoute('/solutions')

    expect(await screen.findByText('Hears the same day if their child is absent')).toBeInTheDocument()
  })
})
