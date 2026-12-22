import type { Job } from '@lib/scheduler.ts'
import { issueDueInvoices } from './invoice-issuing.ts'
import { sendPaymentReminders } from './payment-reminders.ts'
import { syncAllStudentAccess } from './student-access.service.ts'

const ISSUE_HOUR = 4

const ISSUE_MINUTE = 0

/** Reminders go out in the morning, after the day's invoices are issued */
const REMIND_HOUR = 9

const REMIND_MINUTE = 0

/** A suspension is enforced from the open invoices on every request; this sweep records it, and its log entry, for students who don't sign in */
const ACCESS_SYNC_INTERVAL_MS = 60 * 60 * 1000

export const issueInvoicesToday = async () => {
  const count = await issueDueInvoices()
  if (count > 0) console.log(`Issued ${count} invoices`)
}

export const sendPaymentRemindersNow = async () => {
  const count = await sendPaymentReminders()
  if (count > 0) console.log(`Sent payment reminders for ${count} invoices`)
}

export const syncStudentAccessNow = async () => {
  const count = await syncAllStudentAccess()
  if (count > 0) console.log(`Changed the access of ${count} students for overdue payments`)
}

/** Safe on several server instances: an invoice is identified by its student, course and period, so a second run issues nothing, a reminder is claimed before it is sent, and an access change is written once */
export const paymentJobs: Job[] = [
  { name: 'issueInvoices', run: issueInvoicesToday, schedule: { kind: 'daily', hour: ISSUE_HOUR, minute: ISSUE_MINUTE, runOnStart: true } },
  { name: 'sendPaymentReminders', run: sendPaymentRemindersNow, schedule: { kind: 'daily', hour: REMIND_HOUR, minute: REMIND_MINUTE, runOnStart: true } },
  { name: 'syncStudentAccess', run: syncStudentAccessNow, schedule: { kind: 'every', intervalMs: ACCESS_SYNC_INTERVAL_MS, runOnStart: true } },
]
