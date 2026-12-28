import { describe, expect, it } from 'vitest'
import type { Invoice } from '@shigjetademy/shared/payments'
import { splitInvoices } from './invoice-sections'

const makeInvoice = (id: string, status: Invoice['status']): Invoice => ({
  id,
  description: 'Mathematics',
  amount_minor: 10000,
  credit_minor: 0,
  currency: 'EUR',
  due_date: '2026-12-10',
  status,
  issued_at: '2026-12-03T10:00:00.000Z',
  paid_at: null,
  voided_at: null,
  student: { id: 'student-1', first_name: 'Arta', last_name: 'Berisha' },
  course: { id: 'course-1', name: 'Mathematics' },
  is_overdue: false,
  has_pending_payment: false,
  refunded_minor: 0,
  refundable_minor: 0,
})

describe('splitInvoices', () => {
  it('puts open invoices to pay and paid or voided ones in history', () => {
    const { toPay, history } = splitInvoices([makeInvoice('a', 'OPEN'), makeInvoice('b', 'PAID'), makeInvoice('c', 'VOID')])
    expect(toPay.map((invoice) => invoice.id)).toEqual(['a'])
    expect(history.map((invoice) => invoice.id)).toEqual(['b', 'c'])
  })
})
