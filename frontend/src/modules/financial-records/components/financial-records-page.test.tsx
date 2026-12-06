import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Expense, FinancialRecords } from '@shigjetademy/shared/financial-records'
import { buildUser, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const RECORDS: FinancialRecords = {
  totals: [{ currency: 'EUR', collected_minor: 10000, refunded_minor: 2500, fee_minor: 225, expenses_minor: 40000, result_minor: -32725 }],
  entries: [
    { id: 'e-1', kind: 'EXPENSE', date: '2026-11-20', description: 'November rent', party: 'City Properties', category: 'RENT', currency: 'EUR', gross_minor: -40000, fee_minor: 0, net_minor: -40000, is_voided: false },
    { id: 'l-2', kind: 'REFUND', date: '2026-11-12', description: 'Mathematics · Group A · Course fee', party: 'Arta Gashi', category: null, currency: 'EUR', gross_minor: -2500, fee_minor: -75, net_minor: -2425, is_voided: false },
    { id: 'l-1', kind: 'PAYMENT', date: '2026-11-10', description: 'Mathematics · Group A · Course fee', party: 'Arta Gashi', category: null, currency: 'EUR', gross_minor: 10000, fee_minor: 300, net_minor: 9700, is_voided: false },
    { id: 'e-2', kind: 'EXPENSE', date: '2026-11-02', description: 'Wrong entry', party: null, category: 'OTHER', currency: 'EUR', gross_minor: -500, fee_minor: 0, net_minor: -500, is_voided: true },
  ],
}

const serve = () => {
  signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
  server.use(
    http.get('*/api/organizations/org-1/financial-records', () => HttpResponse.json({ data: RECORDS })),
    http.get('*/api/organizations/org-1/profile', () => HttpResponse.json({ data: { currency: 'EUR' } })),
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-04T10:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Financial records', () => {
  it('shows the totals and every line, with a voided expense kept and marked', async () => {
    serve()
    renderRoute('/dashboard/financial-records')

    const totals = await screen.findByRole('region', { name: 'Totals in EUR' })
    expect(within(totals).getByText('€100.00')).toBeInTheDocument()
    expect(within(totals).getByText('€400.00')).toBeInTheDocument()
    expect(within(totals).getByText('-€327.25')).toBeInTheDocument()
    const rows = within(screen.getByRole('table', { name: 'Records' })).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(4)
    expect(within(rows[0]).getByText('November rent')).toBeInTheDocument()
    expect(within(rows[3]).getByText('Void')).toBeInTheDocument()
    expect(within(rows[3]).queryByRole('button', { name: /Void|Edit/ })).not.toBeInTheDocument()
    expect(within(rows[1]).queryByRole('button')).not.toBeInTheDocument()
  })

  it('reads the records for the range chosen, starting on this year', async () => {
    serve()
    const seen: string[] = []
    server.use(
      http.get('*/api/organizations/org-1/financial-records', ({ request }) => {
        const query = new URL(request.url).searchParams
        seen.push(`${query.get('from')}..${query.get('to')}`)
        return HttpResponse.json({ data: RECORDS })
      }),
    )
    const { user } = renderRoute('/dashboard/financial-records')

    await screen.findByRole('table', { name: 'Records' })
    await user.click(screen.getByRole('button', { name: 'Last year' }))

    await vi.waitFor(() => expect(seen).toEqual(['2026-01-01..2026-12-31', '2025-01-01..2025-12-31']))
  })

  it('adds an expense with the amount as money and sends it in minor units', async () => {
    serve()
    let sent: unknown = null
    server.use(
      http.post('*/api/organizations/org-1/financial-records/expenses', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ data: { id: 'e-3' } as Expense }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/dashboard/financial-records')

    await user.click(await screen.findByRole('button', { name: 'Add expense' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add expense' })
    await user.type(within(dialog).getByLabelText('Description'), 'Markers and paper')
    await user.type(within(dialog).getByLabelText('Amount'), '45.50')
    await user.click(within(dialog).getByRole('button', { name: 'Add expense' }))

    await vi.waitFor(() => expect(sent).toMatchObject({ description: 'Markers and paper', amount_minor: 4550, category: 'RENT', currency: 'EUR', incurred_on: '2026-12-04' }))
  })

  it('asks for a description and an amount before sending anything', async () => {
    serve()
    const { user } = renderRoute('/dashboard/financial-records')

    await user.click(await screen.findByRole('button', { name: 'Add expense' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add expense' })
    await user.click(within(dialog).getByRole('button', { name: 'Add expense' }))

    expect(await within(dialog).findByText('Describe the expense.')).toBeInTheDocument()
    expect(within(dialog).getByText(/Enter an amount above zero/)).toBeInTheDocument()
  })

  it('voids an expense after a second click and keeps it on record', async () => {
    serve()
    let isVoided = false
    server.use(
      http.post('*/api/organizations/org-1/financial-records/expenses/e-1/void', () => {
        isVoided = true
        return HttpResponse.json({ data: { id: 'e-1' } })
      }),
    )
    const { user } = renderRoute('/dashboard/financial-records')

    await user.click(await screen.findByRole('button', { name: 'Void November rent' }))
    expect(isVoided).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Confirm void' }))

    await vi.waitFor(() => expect(isVoided).toBe(true))
  })

  it('sends a school admin without the Money permission back to their dashboard', async () => {
    signInAs(buildUser({ memberships: [{ ...OWNER_MEMBERSHIPS[0], role: 'ADMIN', permissions: ['MANAGE_STUDENTS'] }] }))
    const { router } = renderRoute('/dashboard/financial-records')

    await vi.waitFor(() => expect(router.state.location.pathname).not.toBe('/dashboard/financial-records'))
  })
})
