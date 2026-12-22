import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, toDay } from '@lib/calendar-day.ts'
import { prisma } from '@lib/prisma.ts'
import { clearSentEmails, failSends, sentEmails } from '../../../test/fake-mailer.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { sendPaymentReminders } from './payment-reminders.ts'

let world: PaymentWorld
let due: string

/** Midday on that calendar day, so the organization's day is the same whatever its time zone */
const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T11:00:00.000Z`))

const emailsTo = (address: string) => sentEmails().filter((email) => email.to === address)

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setDay('2026-11-10')
  world = await createPaymentWorld()
  due = toDay(world.artaInvoice.due_date)
  clearSentEmails()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('payment reminders before the due date', () => {
  it('emails each child’s parents 3 days before an invoice falls due, once', async () => {
    setDay(addDays({ day: due, days: -3 }))

    expect(await sendPaymentReminders()).toBe(3)
    await sendPaymentReminders()

    // One parent with two children gets one email per invoice; the other family gets theirs
    expect(emailsTo('parent@family.test')).toHaveLength(2)
    expect(emailsTo('other@family.test')).toHaveLength(1)
    expect(sentEmails()).toHaveLength(3)
    const [first] = emailsTo('parent@family.test')
    expect(first?.subject).toBe('Payment due on 17 November 2026: €100.00')
    expect(first?.text).toContain('Hello Drita,')
    expect(first?.text).toContain('payment to Oxford Academy is due on 17 November 2026.')
    expect(first?.text).toContain('Mathematics · Group A · Course fee: €100.00')
    expect(first?.text).toMatch(/Pay online: http:\/\/localhost:5173\/dashboard\/my-children\/[\w-]+\?tab=payments/)
    expect(first?.from.name).toBe('Oxford Academy via Shigjetademy')
  })

  it('sends nothing earlier than 3 days before, and nothing for a paid or void invoice', async () => {
    setDay(addDays({ day: due, days: -4 }))
    expect(await sendPaymentReminders()).toBe(0)

    await prisma.invoice.update({ where: { id: world.artaInvoice.id }, data: { status: 'PAID', paid_at: new Date() } })
    await prisma.invoice.update({ where: { id: world.besaInvoice.id }, data: { status: 'VOID', voided_at: new Date() } })
    setDay(addDays({ day: due, days: -3 }))
    await sendPaymentReminders()

    expect(sentEmails().map((email) => email.to)).toEqual(['other@family.test'])
  })

  it('writes to the student when no parent has an email', async () => {
    await prisma.studentGuardian.deleteMany({ where: { student_id: world.arta.id } })
    setDay(addDays({ day: due, days: -3 }))

    await sendPaymentReminders()

    const [toArta] = emailsTo('arta@student.test')
    expect(toArta?.text).toContain('Hello Arta,')
    expect(toArta?.text).toContain('Your payment to Oxford Academy is due on 17 November 2026.')
    expect(toArta?.text).toContain('http://localhost:5173/dashboard/my-payments')
  })
})

describe('payment reminders after the due date', () => {
  it('emails 3 days after the due date, saying when a private school would pause access, once', async () => {
    setDay(addDays({ day: due, days: 3 }))

    await sendPaymentReminders()
    await sendPaymentReminders()

    const toParent = emailsTo('parent@family.test')
    expect(toParent).toHaveLength(2)
    expect(toParent[0]?.subject).toBe('Overdue payment for Oxford Academy: €100.00')
    expect(toParent[0]?.text).toContain('was due on 17 November 2026 and is still unpaid.')
    expect(toParent[0]?.text).toContain('If it is still unpaid on 18 December 2026,')
    expect(toParent[0]?.text).toContain('learning access pauses until it is paid')
  })

  it('never mentions pausing access for a public school', async () => {
    await prisma.organization.update({ where: { id: world.organization.id }, data: { sector: 'PUBLIC' } })
    setDay(addDays({ day: due, days: 3 }))

    await sendPaymentReminders()

    expect(sentEmails()).toHaveLength(3)
    for (const email of sentEmails()) {
      expect(email.text).toContain('is still unpaid')
      expect(email.text).not.toMatch(/pause|access/i)
    }
  })

  it('does not email about debts older than the grace period when it first runs', async () => {
    setDay(addDays({ day: due, days: 40 }))

    expect(await sendPaymentReminders()).toBe(0)
  })
})

describe('when sending fails', () => {
  it('tries again on the next run and sends it once then', async () => {
    setDay(addDays({ day: due, days: -3 }))
    failSends()

    expect(await sendPaymentReminders()).toBe(0)
    expect(await prisma.invoice.count({ where: { reminded_before_at: { not: null } } })).toBe(0)

    clearSentEmails()
    expect(await sendPaymentReminders()).toBe(3)
    expect(sentEmails()).toHaveLength(3)
  })
})
