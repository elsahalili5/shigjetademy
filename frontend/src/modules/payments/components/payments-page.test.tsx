import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { Invoice, PaymentsSummary, PaymentTransaction, PlatformPaymentsSummary } from '@shigjetademy/shared/payments'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, PLATFORM_ADMIN_ROLES, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const TOTALS = [{ currency: 'EUR', collected_minor: 20000, refunded_minor: 2500, fee_minor: 525, payable_minor: 16975 }] as const

const SUMMARY: PaymentsSummary = { totals: [...TOTALS] }

const buildTransaction = (overrides: Partial<PaymentTransaction>): PaymentTransaction => ({
  id: 'ledger-1',
  kind: 'PAYMENT',
  gross_minor: 10000,
  fee_minor: 300,
  net_minor: 9700,
  fee_rate_bps: 300,
  currency: 'EUR',
  created_at: '2026-11-10T10:00:00.000Z',
  description: 'Mathematics · Course fee',
  organization: { id: 'org-1', name: 'Oxford Academy' },
  student: { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' },
  payer: { first_name: 'Drita', last_name: 'Gashi' },
  ...overrides,
})

const TRANSACTIONS = [
  buildTransaction({ id: 'ledger-2', kind: 'REFUND', gross_minor: -2500, fee_minor: -75, net_minor: -2425 }),
  buildTransaction({ id: 'ledger-1' }),
]

const PAID_INVOICE: Invoice = {
  id: 'invoice-1',
  description: 'Mathematics · Course fee',
  amount_minor: 10000,
  credit_minor: 0,
  currency: 'EUR',
  due_date: '2026-11-17',
  status: 'PAID',
  issued_at: '2026-11-10T09:00:00.000Z',
  paid_at: '2026-11-10T10:00:00.000Z',
  voided_at: null,
  student: { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' },
  course: { id: 'course-1', name: 'Mathematics' },
  is_overdue: false,
  has_pending_payment: false,
  refunded_minor: 0,
  refundable_minor: 10000,
}

const OPEN_INVOICE: Invoice = { ...PAID_INVOICE, id: 'invoice-2', status: 'OPEN', paid_at: null, student: { id: 'student-2', first_name: 'Besa', last_name: 'Gashi' } }

const serveOwner = () => {
  signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
  server.use(
    http.get('*/api/organizations/org-1/payments/summary', () => HttpResponse.json({ data: SUMMARY })),
    http.get('*/api/organizations/org-1/payments/transactions', () => HttpResponse.json({ data: TRANSACTIONS })),
    http.get('*/api/organizations/org-1/invoices', ({ request }) => {
      const status = new URL(request.url).searchParams.get('status')
      return HttpResponse.json({ data: status === 'PAID' ? [PAID_INVOICE] : status === 'OPEN' ? [OPEN_INVOICE] : [] })
    }),
  )
}

describe('The institution’s payments', () => {
  it('shows what was collected, the platform fee and what the institution is owed', async () => {
    serveOwner()
    renderRoute('/dashboard/payments')

    const totals = await screen.findByRole('region', { name: 'Totals in EUR' })
    expect(within(totals).getByText('€200.00')).toBeInTheDocument()
    expect(within(totals).getByText('€25.00')).toBeInTheDocument()
    expect(within(totals).getByText('€5.25')).toBeInTheDocument()
    expect(within(totals).getByText('€169.75')).toBeInTheDocument()
    expect(within(totals).getByText('Owed to you')).toBeInTheDocument()
  })

  it('lists payments and refunds with the fee and net of each', async () => {
    serveOwner()
    renderRoute('/dashboard/payments')

    const table = await screen.findByRole('table', { name: 'Transactions' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(within(rows[0]).getByText('Refund')).toBeInTheDocument()
    expect(within(rows[0]).getByText('-€25.00')).toBeInTheDocument()
    expect(within(rows[0]).getByText('-€0.75')).toBeInTheDocument()
    expect(within(rows[1]).getByText('€100.00')).toBeInTheDocument()
    expect(within(rows[1]).getByText('€3.00')).toBeInTheDocument()
    expect(within(rows[1]).getByText('€97.00')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Paid by Drita Gashi')).toBeInTheDocument()
  })

  it('refunds part of a paid invoice and reads the money again', async () => {
    serveOwner()
    let sent: unknown = null
    server.use(
      http.post('*/api/organizations/org-1/invoices/invoice-1/refund', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ data: { id: 'refund-1', amount_minor: 2500, refunded_minor: 2500 } }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/dashboard/payments')

    await user.click(await screen.findByRole('tab', { name: /Invoices/ }))
    await user.click(await screen.findByRole('tab', { name: /Paid/ }))
    await user.click(await screen.findByRole('button', { name: 'Refund Mathematics · Course fee for Arta Gashi' }))
    const dialog = await screen.findByRole('dialog', { name: 'Refund payment' })
    const amount = within(dialog).getByLabelText(/Amount to refund/)
    await user.clear(amount)
    await user.type(amount, '25')
    await user.click(within(dialog).getByRole('button', { name: 'Refund' }))

    await vi.waitFor(() => expect(sent).toEqual({ amount_minor: 2500 }))
  })

  it('does not send a refund for more than is left', async () => {
    serveOwner()
    const { user } = renderRoute('/dashboard/payments')

    await user.click(await screen.findByRole('tab', { name: /Invoices/ }))
    await user.click(await screen.findByRole('tab', { name: /Paid/ }))
    await user.click(await screen.findByRole('button', { name: /Refund Mathematics/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Refund payment' })
    const amount = within(dialog).getByLabelText(/Amount to refund/)
    await user.clear(amount)
    await user.type(amount, '150')
    await user.click(within(dialog).getByRole('button', { name: 'Refund' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enter an amount between')
  })

  it('voids an open invoice after a second click', async () => {
    serveOwner()
    let isVoided = false
    server.use(
      http.post('*/api/organizations/org-1/invoices/invoice-2/void', () => {
        isVoided = true
        return HttpResponse.json({ data: { ...OPEN_INVOICE, status: 'VOID' } })
      }),
    )
    const { user } = renderRoute('/dashboard/payments')

    await user.click(await screen.findByRole('tab', { name: /Invoices/ }))
    await user.click(await screen.findByRole('button', { name: 'Void Mathematics · Course fee for Besa Gashi' }))
    expect(isVoided).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Confirm void' }))

    await vi.waitFor(() => expect(isVoided).toBe(true))
  })

  it('lists students with credit and refunds it after a second click', async () => {
    serveOwner()
    let refundedFor = ''
    server.use(
      http.get('*/api/organizations/org-1/payments/credits', () =>
        HttpResponse.json({ data: refundedFor ? [] : [{ student: { id: 'student-1', first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-1' }, amount_minor: 7000, currency: 'EUR' }] }),
      ),
      http.post('*/api/organizations/org-1/students/:studentId/credit/refund', ({ params }) => {
        refundedFor = String(params.studentId)
        return HttpResponse.json({ data: { refunded_minor: 7000, failed_minor: 0 } }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/dashboard/payments')

    await user.click(await screen.findByRole('tab', { name: 'Credit' }))
    const list = await screen.findByRole('list', { name: 'Students with credit' })
    expect(within(list).getByRole('listitem')).toHaveTextContent('€70.00')
    await user.click(within(list).getByRole('button', { name: 'Refund the credit of Arta Gashi' }))
    await user.click(within(within(list).getByRole('group', { name: 'Refund the credit of Arta Gashi' })).getByRole('button', { name: 'Refund' }))

    expect(await screen.findByText('€70.00 refunded.')).toBeInTheDocument()
    expect(screen.getByText('No student has credit')).toBeInTheDocument()
    expect(refundedFor).toBe('student-1')
  })

  it('sends a school admin without the permission back to their dashboard', async () => {
    const admin: AuthUser['memberships'] = [{ ...OWNER_MEMBERSHIPS[0], role: 'ADMIN', permissions: ['MANAGE_STUDENTS'], organization: { ...OWNER_MEMBERSHIPS[0].organization, ...DEFAULT_SETTINGS } }]
    signInAs(buildUser({ memberships: admin }))
    const { router } = renderRoute('/dashboard/payments')

    await vi.waitFor(() => expect(router.state.location.pathname).not.toBe('/dashboard/payments'))
  })
})

describe('The platform’s payments', () => {
  const PLATFORM_SUMMARY: PlatformPaymentsSummary = {
    totals: [...TOTALS],
    organizations: [
      { organization: { id: 'org-1', name: 'Oxford Academy' }, totals: [{ ...TOTALS[0], collected_minor: 15000, refunded_minor: 0, fee_minor: 450, payable_minor: 14550 }] },
      { organization: { id: 'org-2', name: 'Yllka Kindergarten' }, totals: [{ ...TOTALS[0], collected_minor: 5000, refunded_minor: 2500, fee_minor: 75, payable_minor: 2425 }] },
    ],
    months: [
      { month: '2026-12', totals: [...TOTALS] },
      { month: '2026-11', totals: [] },
    ],
  }

  it('shows platform admins everything processed, the fee and each institution’s commission', async () => {
    signInAs(buildUser({ user_roles: PLATFORM_ADMIN_ROLES }))
    server.use(
      http.get('*/api/organizations', () => HttpResponse.json({ data: [] })),
      http.get('*/api/platform/payments/summary', () => HttpResponse.json({ data: PLATFORM_SUMMARY })),
      http.get('*/api/platform/payments/transactions', () => HttpResponse.json({ data: TRANSACTIONS })),
    )
    renderRoute('/dashboard/payments')

    const totals = await screen.findByRole('region', { name: 'Totals in EUR' })
    expect(within(totals).getByText('€5.25')).toBeInTheDocument()
    expect(within(totals).getByText('Owed to institutions')).toBeInTheDocument()
    const breakdown = await screen.findByRole('table', { name: 'Commission by institution' })
    expect(within(breakdown).getByRole('row', { name: /Yllka Kindergarten/ })).toHaveTextContent('€0.75')
    const byMonth = screen.getByRole('table', { name: 'Commission by month' })
    expect(within(byMonth).getByRole('row', { name: /December 2026/ })).toHaveTextContent('€5.25')
    expect(within(byMonth).getByRole('row', { name: /November 2026/ })).toHaveTextContent('–')
    expect(within(await screen.findByRole('table', { name: 'Transactions' })).getAllByText('Oxford Academy')).toHaveLength(2)
  })
})
