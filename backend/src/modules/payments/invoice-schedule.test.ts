import { describe, expect, it } from 'vitest'
import type { CoursePayment } from '@shigjetademy/shared/payments'
import { getInvoiceSchedule } from './invoice-schedule.ts'

const YEAR = 'year-1'

const base = { enrolledOn: '2026-09-15', withdrawnOn: null, academicYearId: YEAR }

type Params = Partial<Parameters<typeof getInvoiceSchedule>[0]> & { payment: CoursePayment; today: string }

const schedule = (params: Params) => getInvoiceSchedule({ ...base, ...params })

const ONE_TIME: CoursePayment = { payment_type: 'ONE_TIME', amount_minor: 12_000, currency: 'EUR' }
const MONTHLY: CoursePayment = { payment_type: 'MONTHLY', amount_minor: 4_500, currency: 'EUR' }
const YEARLY: CoursePayment = { payment_type: 'YEARLY', amount_minor: 90_000, currency: 'EUR' }
const CUSTOM: CoursePayment = {
  payment_type: 'CUSTOM',
  currency: 'EUR',
  installments: [
    { amount_minor: 5_000, due_after_days: 0 },
    { amount_minor: 5_000, due_after_days: 60 },
    { amount_minor: 2_000, due_after_days: 120 },
  ],
}

describe('getInvoiceSchedule', () => {
  it('invoices nothing for a free course', () => {
    expect(schedule({ payment: { payment_type: 'FREE' }, today: '2027-06-01' })).toEqual([])
  })

  it('invoices a one-time course once, at enrolment, due a week later', () => {
    const [invoice, ...rest] = schedule({ payment: ONE_TIME, today: '2026-09-15' })

    expect(rest).toEqual([])
    expect(invoice).toMatchObject({ periodKey: `once:${YEAR}`, amountMinor: 12_000, issueOn: '2026-09-15', dueDate: '2026-09-22' })
    expect(schedule({ payment: ONE_TIME, today: '2027-06-01' })).toHaveLength(1)
  })

  it('invoices the enrolment month at once, then one invoice on the 1st of each month', () => {
    const invoices = schedule({ payment: MONTHLY, today: '2026-11-01' })

    expect(invoices.map((invoice) => [invoice.periodKey, invoice.issueOn, invoice.dueDate])).toEqual([
      ['m:2026-09', '2026-09-15', '2026-09-22'],
      ['m:2026-10', '2026-10-01', '2026-10-08'],
      ['m:2026-11', '2026-11-01', '2026-11-08'],
    ])
    expect(invoices[0]).toMatchObject({ label: 'September 2026', periodStart: '2026-09-15', periodEnd: '2026-09-30' })
  })

  it('does not invoice a month before it starts', () => {
    expect(schedule({ payment: MONTHLY, today: '2026-09-30' }).map((invoice) => invoice.periodKey)).toEqual(['m:2026-09'])
    expect(schedule({ payment: MONTHLY, today: '2026-10-01' }).map((invoice) => invoice.periodKey)).toEqual(['m:2026-09', 'm:2026-10'])
  })

  it('crosses the end of a year', () => {
    const keys = schedule({ payment: { ...MONTHLY, amount_minor: 100 }, enrolledOn: '2026-11-20', today: '2027-01-02' }).map((invoice) => invoice.periodKey)

    expect(keys).toEqual(['m:2026-11', 'm:2026-12', 'm:2027-01'])
  })

  it('invoices a yearly course on the day of enrolment and each anniversary', () => {
    const invoices = schedule({ payment: YEARLY, today: '2028-09-15' })

    expect(invoices.map((invoice) => [invoice.periodKey, invoice.issueOn])).toEqual([
      ['y:2026', '2026-09-15'],
      ['y:2027', '2027-09-15'],
      ['y:2028', '2028-09-15'],
    ])
    expect(invoices[0]).toMatchObject({ periodStart: '2026-09-15', periodEnd: '2027-09-14' })
  })

  it('moves a 29 February anniversary to the 28th in other years', () => {
    const keys = schedule({ payment: YEARLY, enrolledOn: '2028-02-29', today: '2029-03-01' }).map((invoice) => invoice.issueOn)

    expect(keys).toEqual(['2028-02-29', '2029-02-28'])
  })

  it('invoices custom installments by days after enrolment, each issued two weeks before it falls due and never before enrolment', () => {
    const invoices = schedule({ payment: CUSTOM, today: '2027-06-01' })

    expect(invoices.map((invoice) => [invoice.periodKey, invoice.label, invoice.issueOn, invoice.dueDate])).toEqual([
      [`inst:${YEAR}:1`, 'Installment 1 of 3', '2026-09-15', '2026-09-15'],
      [`inst:${YEAR}:2`, 'Installment 2 of 3', '2026-10-31', '2026-11-14'],
      [`inst:${YEAR}:3`, 'Installment 3 of 3', '2026-12-30', '2027-01-13'],
    ])
    expect(invoices.map((invoice) => invoice.installmentPosition)).toEqual([1, 2, 3])
  })

  it('holds a custom installment back until two weeks before it falls due', () => {
    expect(schedule({ payment: CUSTOM, today: '2026-10-30' }).map((invoice) => invoice.installmentPosition)).toEqual([1])
    expect(schedule({ payment: CUSTOM, today: '2026-10-31' }).map((invoice) => invoice.installmentPosition)).toEqual([1, 2])
  })

  it('stops issuing from the day a student withdraws, for every kind of plan', () => {
    const withdrawnOn = '2026-11-10'

    expect(schedule({ payment: MONTHLY, withdrawnOn, today: '2027-06-01' }).map((invoice) => invoice.periodKey)).toEqual(['m:2026-09', 'm:2026-10', 'm:2026-11'])
    expect(schedule({ payment: CUSTOM, withdrawnOn, today: '2027-06-01' }).map((invoice) => invoice.installmentPosition)).toEqual([1, 2])
    expect(schedule({ payment: YEARLY, withdrawnOn: '2027-09-15', today: '2028-06-01' }).map((invoice) => invoice.periodKey)).toEqual(['y:2026'])
  })

  it('issues nothing for an enrolment withdrawn on the day it began', () => {
    expect(schedule({ payment: ONE_TIME, withdrawnOn: '2026-09-15', today: '2026-09-15' })).toEqual([])
  })

  it('keeps each school year’s one-time and custom invoices apart, so a returning student is invoiced again', () => {
    const next = schedule({ payment: ONE_TIME, academicYearId: 'year-2', enrolledOn: '2027-09-10', today: '2027-09-10' })

    expect(next[0]?.periodKey).toBe('once:year-2')
  })

  it('gives the same answer every time', () => {
    const params = { payment: CUSTOM, today: '2027-01-01' }

    expect(schedule(params)).toEqual(schedule(params))
  })
})
