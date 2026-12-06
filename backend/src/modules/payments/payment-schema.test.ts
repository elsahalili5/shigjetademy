import { describe, expect, it } from 'vitest'
import { prisma } from '@lib/prisma.ts'
import { addInvoice, createPaymentFixture } from '../../../test/payments.ts'

// The rules the database keeps by itself, so no code path can break them
describe('payment tables', () => {
  const addPayment = (fixture: Awaited<ReturnType<typeof createPaymentFixture>>, overrides: Record<string, unknown> = {}) =>
    prisma.payment.create({
      data: { organization_id: fixture.organization.id, invoice_id: fixture.invoice.id, student_id: fixture.student.id, provider: 'FAKE', amount_minor: 10_000, currency: 'EUR', ...overrides },
    })

  it('keeps each course plan version once, and refuses terms that do not fit the plan type', async () => {
    const { course } = await createPaymentFixture()

    await expect(prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: 'FREE' } })).rejects.toThrow()
    await expect(prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 2, payment_type: 'FREE', amount_minor: 500, currency: 'EUR' } })).rejects.toThrow()
    await expect(prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 3, payment_type: 'MONTHLY', amount_minor: 0, currency: 'EUR' } })).rejects.toThrow()
    await expect(prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 4, payment_type: 'CUSTOM', amount_minor: 500, currency: 'EUR' } })).rejects.toThrow()
    await expect(prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 5, payment_type: 'FREE' } })).resolves.toBeDefined()
  })

  it('refuses an installment with no amount or a negative due day, and a repeated position', async () => {
    const { course } = await createPaymentFixture()
    const plan = await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 2, payment_type: 'CUSTOM', currency: 'EUR' } })

    await expect(prisma.coursePaymentInstallment.create({ data: { plan_id: plan.id, position: 1, amount_minor: 0, due_after_days: 0 } })).rejects.toThrow()
    await expect(prisma.coursePaymentInstallment.create({ data: { plan_id: plan.id, position: 1, amount_minor: 100, due_after_days: -1 } })).rejects.toThrow()
    await prisma.coursePaymentInstallment.create({ data: { plan_id: plan.id, position: 1, amount_minor: 100, due_after_days: 0 } })
    await expect(prisma.coursePaymentInstallment.create({ data: { plan_id: plan.id, position: 1, amount_minor: 100, due_after_days: 5 } })).rejects.toThrow()
  })

  it('issues one invoice per student, course and period, and refuses an empty amount', async () => {
    const fixture = await createPaymentFixture()
    const again = { organizationId: fixture.organization.id, studentId: fixture.student.id, courseId: fixture.course.id, groupId: fixture.group.id, enrolmentId: fixture.enrolment.id, planId: fixture.plan.id }

    await expect(addInvoice({ ...again })).rejects.toThrow()
    await expect(addInvoice({ ...again, periodKey: 'm:2026-11', amountMinor: 0 })).rejects.toThrow()
    await expect(addInvoice({ ...again, periodKey: 'm:2026-11' })).resolves.toBeDefined()
  })

  it('lets one payment succeed per invoice, however many were started', async () => {
    const fixture = await createPaymentFixture()
    const first = await addPayment(fixture, { provider_checkout_id: 'cs_1' })
    const second = await addPayment(fixture, { provider_checkout_id: 'cs_2' })

    await prisma.payment.update({ where: { id: first.id }, data: { status: 'SUCCEEDED', paid_at: new Date() } })

    await expect(prisma.payment.update({ where: { id: second.id }, data: { status: 'SUCCEEDED', paid_at: new Date() } })).rejects.toThrow()
  })

  it('keeps a provider checkout and a provider payment to one record each', async () => {
    const fixture = await createPaymentFixture()
    await addPayment(fixture, { provider_checkout_id: 'cs_1', provider_payment_id: 'pi_1' })

    await expect(addPayment(fixture, { provider_checkout_id: 'cs_1' })).rejects.toThrow()
    await expect(addPayment(fixture, { provider_payment_id: 'pi_1' })).rejects.toThrow()
  })

  it('writes a payment’s ledger entry once, with a fee and net that add up to the gross', async () => {
    const fixture = await createPaymentFixture()
    const payment = await addPayment(fixture)
    const entry = { organization_id: fixture.organization.id, payment_id: payment.id, invoice_id: fixture.invoice.id, kind: 'PAYMENT' as const, currency: 'EUR', fee_rate_bps: 300 }

    await expect(prisma.ledgerEntry.create({ data: { ...entry, gross_minor: 10_000, fee_minor: 300, net_minor: 9_000 } })).rejects.toThrow()
    await expect(prisma.ledgerEntry.create({ data: { ...entry, gross_minor: -10_000, fee_minor: -300, net_minor: -9_700 } })).rejects.toThrow()
    await expect(prisma.ledgerEntry.create({ data: { ...entry, gross_minor: 10_000, fee_minor: 300, net_minor: 9_700, fee_rate_bps: 10_001 } })).rejects.toThrow()
    await prisma.ledgerEntry.create({ data: { ...entry, gross_minor: 10_000, fee_minor: 300, net_minor: 9_700 } })
    await expect(prisma.ledgerEntry.create({ data: { ...entry, gross_minor: 10_000, fee_minor: 300, net_minor: 9_700 } })).rejects.toThrow()
  })

  it('allows a refund entry with negative amounts next to the payment’s own entry', async () => {
    const fixture = await createPaymentFixture()
    const payment = await addPayment(fixture)
    const entry = { organization_id: fixture.organization.id, payment_id: payment.id, invoice_id: fixture.invoice.id, currency: 'EUR', fee_rate_bps: 300 }
    await prisma.ledgerEntry.create({ data: { ...entry, kind: 'PAYMENT', gross_minor: 10_000, fee_minor: 300, net_minor: 9_700 } })

    const refundRow = () => prisma.refund.create({ data: { organization_id: fixture.organization.id, payment_id: payment.id, invoice_id: fixture.invoice.id, amount_minor: 5_000, currency: 'EUR', status: 'SUCCEEDED' } })
    const refundEntry = { ...entry, kind: 'REFUND' as const, gross_minor: -5_000, fee_minor: -150, net_minor: -4_850 }

    await expect(prisma.ledgerEntry.create({ data: { ...refundEntry, refund_id: (await refundRow()).id } })).resolves.toBeDefined()
    await expect(prisma.ledgerEntry.create({ data: { ...refundEntry, refund_id: (await refundRow()).id } })).resolves.toBeDefined()
  })

  it('ties a refund entry to its refund, once, and keeps the payment’s own entry free of one', async () => {
    const fixture = await createPaymentFixture()
    const payment = await addPayment(fixture)
    const entry = { organization_id: fixture.organization.id, payment_id: payment.id, invoice_id: fixture.invoice.id, currency: 'EUR', fee_rate_bps: 300 }
    const refund = await prisma.refund.create({ data: { organization_id: fixture.organization.id, payment_id: payment.id, invoice_id: fixture.invoice.id, amount_minor: 5_000, currency: 'EUR', status: 'SUCCEEDED' } })
    const refundEntry = { ...entry, kind: 'REFUND' as const, gross_minor: -5_000, fee_minor: -150, net_minor: -4_850 }

    await expect(prisma.ledgerEntry.create({ data: refundEntry })).rejects.toThrow()
    await expect(prisma.ledgerEntry.create({ data: { ...entry, kind: 'PAYMENT', gross_minor: 10_000, fee_minor: 300, net_minor: 9_700, refund_id: refund.id } })).rejects.toThrow()
    await prisma.ledgerEntry.create({ data: { ...refundEntry, refund_id: refund.id } })
    await expect(prisma.ledgerEntry.create({ data: { ...refundEntry, refund_id: refund.id } })).rejects.toThrow()
    await expect(prisma.refund.create({ data: { organization_id: fixture.organization.id, payment_id: payment.id, invoice_id: fixture.invoice.id, amount_minor: 0, currency: 'EUR' } })).rejects.toThrow()
  })

  it('keeps a webhook event to one record per provider and event id', async () => {
    await prisma.paymentWebhookEvent.create({ data: { provider: 'STRIPE', event_id: 'evt_1', event_type: 'checkout.session.completed', payload: {} } })

    await expect(prisma.paymentWebhookEvent.create({ data: { provider: 'STRIPE', event_id: 'evt_1', event_type: 'checkout.session.completed', payload: {} } })).rejects.toThrow()
    await expect(prisma.paymentWebhookEvent.create({ data: { provider: 'FAKE', event_id: 'evt_1', event_type: 'x', payload: {} } })).resolves.toBeDefined()
  })

  it('refuses to remove a course, student, group or organization that invoices depend on', async () => {
    const fixture = await createPaymentFixture()

    await expect(prisma.course.delete({ where: { id: fixture.course.id } })).rejects.toThrow()
    await expect(prisma.student.delete({ where: { id: fixture.student.id } })).rejects.toThrow()
    await expect(prisma.group.delete({ where: { id: fixture.group.id } })).rejects.toThrow()
    await expect(prisma.organization.delete({ where: { id: fixture.organization.id } })).rejects.toThrow()
  })
})
