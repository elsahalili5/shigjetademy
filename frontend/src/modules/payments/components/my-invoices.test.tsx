import type { ReactNode } from 'react'
import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { MyChild, MyChildDetail } from '@shigjetademy/shared/guardians'
import type { Invoice } from '@shigjetademy/shared/payments'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { TIMETABLE_GROUP } from '#/test/timetable-fixtures'
import { goToCheckout } from '../utils/go-to-checkout'

vi.mock('../utils/go-to-checkout', () => ({ goToCheckout: vi.fn() }))

// Stripe's own form is a separate site in an iframe: here it is a stand-in that reports a payment when its button is pressed
vi.mock('../utils/stripe-loader', () => ({ getStripe: vi.fn(() => Promise.resolve({})) }))
vi.mock('@stripe/react-stripe-js', () => ({
  EmbeddedCheckoutProvider: ({ children, options }: { children: ReactNode; options: { clientSecret: string; onComplete: () => void } }) => (
    <div data-secret={options.clientSecret}>
      {children}
      <button type="button" onClick={options.onComplete}>
        Stand-in: card paid
      </button>
    </div>
  ),
  EmbeddedCheckout: () => <p>Stripe payment form</p>,
}))

const membership = (role: 'STUDENT' | 'GUARDIAN'): AuthUser['memberships'] => [
  { id: 'membership-9', role, permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const ARTA: MyChild = { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' }

const buildInvoice = (overrides: Partial<Invoice>): Invoice => ({
  id: 'invoice-1',
  description: 'Mathematics',
  amount_minor: 12000,
  credit_minor: 0,
  currency: 'EUR',
  due_date: '2026-12-10',
  status: 'OPEN',
  issued_at: '2026-12-03T10:00:00.000Z',
  paid_at: null,
  voided_at: null,
  student: { id: ARTA.id, first_name: 'Arta', last_name: 'Gashi' },
  course: { id: 'course-1', name: 'Mathematics' },
  is_overdue: false,
  has_pending_payment: false,
  refunded_minor: 0,
  refundable_minor: 0,
  ...overrides,
})

const OPEN = buildInvoice({ id: 'invoice-open', description: 'Mathematics, instalment 1' })
const PAID = buildInvoice({ id: 'invoice-paid', description: 'Physics', status: 'PAID', paid_at: '2026-11-20T09:00:00.000Z' })
const PROCESSING = buildInvoice({ id: 'invoice-processing', description: 'Chemistry', has_pending_payment: true })

const serveStudent = (invoices: Invoice[]) => {
  signInAs(buildUser({ memberships: membership('STUDENT') }))
  server.use(http.get('*/api/organizations/org-1/me/invoices', () => HttpResponse.json({ data: invoices })))
}

beforeEach(() => {
  vi.mocked(goToCheckout).mockClear()
})

describe('A student’s payments', () => {
  it('lists what is due above what is paid, each with its amount', async () => {
    serveStudent([OPEN, PAID])
    renderRoute('/dashboard/my-payments')

    const toPay = await screen.findByRole('region', { name: 'To pay' })
    expect(within(toPay).getByText('Mathematics, instalment 1')).toBeInTheDocument()
    expect(within(toPay).getByText('€120.00')).toBeInTheDocument()
    const history = screen.getByRole('region', { name: 'History' })
    expect(within(history).getByRole('heading', { name: 'Physics' })).toBeInTheDocument()
    expect(within(history).getAllByText('20 Nov 2026').length).toBeGreaterThan(0)
    expect(within(history).queryByRole('button', { name: /Pay/ })).not.toBeInTheDocument()
  })

  it('starts the payment and sends the payer to the provider’s page', async () => {
    serveStudent([OPEN])
    server.use(http.post('*/api/organizations/org-1/me/invoices/invoice-open/checkout', () => HttpResponse.json({ data: { url: 'https://checkout.example/session' } })))
    const { user } = renderRoute('/dashboard/my-payments')

    await user.click(await screen.findByRole('button', { name: 'Pay Mathematics, instalment 1' }))

    await vi.waitFor(() => expect(goToCheckout).toHaveBeenCalledWith('https://checkout.example/session'))
  })

  it('shows the payment form inside the page for a provider that offers one, and no redirect', async () => {
    serveStudent([OPEN])
    server.use(http.post('*/api/organizations/org-1/me/invoices/invoice-open/checkout', () => HttpResponse.json({ data: { url: null, client_secret: 'cs_secret_1' } })))
    const { user } = renderRoute('/dashboard/my-payments')

    await user.click(await screen.findByRole('button', { name: 'Pay Mathematics, instalment 1' }))

    const dialog = await screen.findByRole('dialog', { name: 'Pay Mathematics, instalment 1' })
    expect(within(dialog).getByText('Stripe payment form')).toBeInTheDocument()
    expect(dialog.querySelector('[data-secret="cs_secret_1"]')).not.toBeNull()
    expect(goToCheckout).not.toHaveBeenCalled()
  })

  it('closes the form once the card is paid and says the payment is being confirmed', async () => {
    serveStudent([OPEN])
    server.use(http.post('*/api/organizations/org-1/me/invoices/invoice-open/checkout', () => HttpResponse.json({ data: { url: null, client_secret: 'cs_secret_1' } })))
    const { user } = renderRoute('/dashboard/my-payments')

    await user.click(await screen.findByRole('button', { name: 'Pay Mathematics, instalment 1' }))
    await user.click(await screen.findByRole('button', { name: 'Stand-in: card paid' }))

    expect(await screen.findByRole('button', { name: 'Pay Mathematics, instalment 1' })).toHaveTextContent('Confirming payment…')
    expect(screen.queryByRole('dialog', { name: 'Pay Mathematics, instalment 1' })).not.toBeInTheDocument()
  })

  it('shows why a payment could not start and lets them try again', async () => {
    serveStudent([OPEN])
    server.use(http.post('*/api/organizations/org-1/me/invoices/invoice-open/checkout', () => HttpResponse.json({ error: 'Online payments aren’t set up yet.' }, { status: 503 })))
    const { user } = renderRoute('/dashboard/my-payments')

    await user.click(await screen.findByRole('button', { name: 'Pay Mathematics, instalment 1' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Online payments aren’t set up yet.')
    expect(screen.getByRole('button', { name: 'Pay Mathematics, instalment 1' })).toBeEnabled()
    expect(goToCheckout).not.toHaveBeenCalled()
  })

  it('flags a payment that was started and still lets the invoice be paid, so an abandoned try never blocks a new one', async () => {
    serveStudent([PROCESSING])
    renderRoute('/dashboard/my-payments')

    expect(await screen.findByText('Payment started')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pay Chemistry' })).toBeEnabled()
  })

  it('shows what was refunded on a paid invoice', async () => {
    serveStudent([buildInvoice({ id: 'a', description: 'Physics', status: 'PAID', paid_at: '2026-11-20T09:00:00.000Z', refunded_minor: 2500 }), buildInvoice({ id: 'b', description: 'Biology', status: 'PAID', paid_at: '2026-11-21T09:00:00.000Z', refunded_minor: 12000 })])
    renderRoute('/dashboard/my-payments')

    expect(await screen.findByText('€25.00 refunded')).toBeInTheDocument()
    expect(screen.getByText('Refunded in full')).toBeInTheDocument()
  })

  it('opens a receipt for a paid invoice with who paid for what, and no receipt for an unpaid one', async () => {
    serveStudent([OPEN, PAID])
    const { user } = renderRoute('/dashboard/my-payments')

    await user.click(await screen.findByRole('button', { name: 'Receipt for Physics' }))

    const receipt = await screen.findByRole('dialog', { name: 'Receipt' })
    expect(within(receipt).getByText('Oxford Academy')).toBeInTheDocument()
    expect(within(receipt).getByText('Physics')).toBeInTheDocument()
    expect(within(receipt).getByText('€120.00')).toBeInTheDocument()
    expect(within(receipt).getByText('20 Nov 2026')).toBeInTheDocument()
    expect(within(receipt).getByText(/^RC-/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Receipt for Mathematics, instalment 1' })).not.toBeInTheDocument()
  })

  it('shows the credit left from a course they moved away from, and what of an invoice it paid', async () => {
    serveStudent([buildInvoice({ id: 'invoice-english', description: 'English', amount_minor: 3000, credit_minor: 2000 }), buildInvoice({ id: 'invoice-art', description: 'Art', status: 'PAID', paid_at: '2026-11-20T09:00:00.000Z', amount_minor: 3000, credit_minor: 3000 })])
    server.use(http.get('*/api/organizations/org-1/me/credit', () => HttpResponse.json({ data: [{ amount_minor: 7000, currency: 'EUR' }] })))
    renderRoute('/dashboard/my-payments')

    expect(await screen.findByText('€70.00 credit')).toBeInTheDocument()
    expect(screen.getByText(/It pays your next invoices for any of your courses automatically/)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'To pay' })).getByText('€20.00 paid with credit, €10.00 left to pay')).toBeInTheDocument()
    // An open invoice part paid by credit can still be paid; the server charges only what is left
    expect(within(screen.getByRole('region', { name: 'To pay' })).getByRole('button', { name: 'Pay English' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'History' })).getByText('Paid with credit')).toBeInTheDocument()
  })

  it('flags an overdue invoice', async () => {
    serveStudent([buildInvoice({ is_overdue: true })])
    renderRoute('/dashboard/my-payments')

    expect(await screen.findByText('Overdue')).toBeInTheDocument()
  })

  it('says nothing is owed yet when there are no invoices', async () => {
    serveStudent([])
    renderRoute('/dashboard/my-payments')

    expect(await screen.findByText('No payments yet.')).toBeInTheDocument()
  })

  it('tells them what happens after paying', async () => {
    serveStudent([OPEN])
    renderRoute('/dashboard/my-payments?payment=success')
    expect(await screen.findByText(/shows as paid as soon as the payment provider confirms it/)).toBeInTheDocument()
  })

  it('says nothing was charged after cancelling', async () => {
    serveStudent([OPEN])
    renderRoute('/dashboard/my-payments?payment=cancelled')
    expect(await screen.findByText(/nothing was charged/)).toBeInTheDocument()
  })
})

describe('A parent’s payments for a child', () => {
  const serveGuardian = (invoices: Invoice[]) => {
    signInAs(buildUser({ memberships: membership('GUARDIAN') }))
    const detail: MyChildDetail = { student: ARTA, groups: [TIMETABLE_GROUP], rescheduled_lessons: [], attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } }
    server.use(
      http.get('*/api/organizations/org-1/me/children/student-1/invoices', () => HttpResponse.json({ data: invoices })),
      http.get('*/api/organizations/org-1/me/children/student-1', () => HttpResponse.json({ data: detail })),
      http.get('*/api/organizations/org-1/me/children', () => HttpResponse.json({ data: [ARTA] })),
    )
  }

  it('reads the child’s invoices on a Payments tab and pays them with the child’s checkout', async () => {
    serveGuardian([OPEN])
    server.use(http.post('*/api/organizations/org-1/me/children/student-1/invoices/invoice-open/checkout', () => HttpResponse.json({ data: { url: 'https://checkout.example/child' } })))
    const { user } = renderRoute('/dashboard/my-children/student-1?tab=payments')

    expect(within(await screen.findByRole('navigation', { name: 'Child sections' })).getByRole('link', { name: 'Payments' })).toHaveAttribute('aria-current', 'page')
    await user.click(await screen.findByRole('button', { name: 'Pay Mathematics, instalment 1' }))

    await vi.waitFor(() => expect(goToCheckout).toHaveBeenCalledWith('https://checkout.example/child'))
  })
})
