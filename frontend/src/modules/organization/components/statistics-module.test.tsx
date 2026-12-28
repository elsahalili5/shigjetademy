import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { PlatformStats } from '@shigjetademy/shared/organization'
import { buildUser, PLATFORM_ADMIN_ROLES, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const QUIET: PlatformStats['needs_attention'] = {
  unfinished_setup: { count: 0, people: [] },
  unconfirmed_accounts: 0,
  failed_payments: { count: 0, items: [] },
  failed_refunds: { count: 0, items: [] },
}

const buildStats = (overrides: Partial<PlatformStats> = {}): PlatformStats => ({
  organizations: { total: 3, active: 3, suspended: 0 },
  new_organizations_this_month: 1,
  users_total: 40,
  members_by_role: { OWNER: 3, ADMIN: 2, LECTURER: 5, STUDENT: 25, GUARDIAN: 5 },
  organizations_per_week: [{ week_start: '2026-12-21', count: 1 }],
  organizations_by_type: [{ type: 'ACADEMY', count: 3 }],
  commission: { total: [{ currency: 'EUR', fee_minor: 5_100 }], this_month: [{ currency: 'EUR', fee_minor: 1_200 }] },
  needs_attention: QUIET,
  ...overrides,
})

const openOverview = (stats: PlatformStats) => {
  signInAs(buildUser({ user_roles: PLATFORM_ADMIN_ROLES }))
  server.use(http.get('*/api/organizations/stats', () => HttpResponse.json({ data: stats })))
  return renderRoute('/dashboard/statistics')
}

describe('the platform admin’s Overview', () => {
  it('shows Shigjetademy’s commission this month and in total, with the way to the payments', async () => {
    openOverview(buildStats())

    const commission = within(await screen.findByRole('region', { name: 'Commission' }))
    expect(commission.getByText('€12.00')).toBeInTheDocument()
    expect(commission.getByText('€51.00')).toBeInTheDocument()
    expect(commission.getByRole('link', { name: 'Open payments' })).toHaveAttribute('href', '/dashboard/payments')
  })

  it('lists what needs attention, and only the kinds that have something in them', async () => {
    openOverview(
      buildStats({
        needs_attention: {
          ...QUIET,
          unfinished_setup: { count: 2, people: [{ id: 'u-1', name: 'Drita Hoxha', email: 'drita@school.test', signed_up_at: '2026-12-20T09:00:00.000Z' }] },
          unconfirmed_accounts: 3,
          failed_payments: { count: 1, items: [{ id: 'p-1', organization_name: 'Oxford Academy', amount_minor: 4_500, currency: 'EUR', reason: 'Card declined', at: '2026-12-22T09:00:00.000Z' }] },
        },
      }),
    )

    const attention = within(await screen.findByRole('region', { name: 'Needs attention' }))
    expect(attention.getByText('2 people confirmed their email but haven’t set up a school')).toBeInTheDocument()
    expect(attention.getByText('Drita Hoxha')).toBeInTheDocument()
    expect(attention.getByText('and 1 more')).toBeInTheDocument()
    expect(attention.getByText('3 sign-ups are waiting for email confirmation')).toBeInTheDocument()
    expect(attention.getByText('1 payment failed in the last 30 days')).toBeInTheDocument()
    expect(attention.getByText('Card declined')).toBeInTheDocument()
    expect(attention.queryByText(/refund/)).not.toBeInTheDocument()
  })

  it('says so when nothing needs attention, and when no commission has been earned yet', async () => {
    openOverview(buildStats({ commission: { total: [], this_month: [] } }))

    expect(await screen.findByText('Nothing needs attention right now.')).toBeInTheDocument()
    expect(screen.getByText('No commission yet: no school has been paid online.')).toBeInTheDocument()
  })
})
