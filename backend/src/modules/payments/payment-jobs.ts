import type { Job } from '@lib/scheduler.ts'
import { issueDueInvoices } from './invoice-issuing.ts'

const ISSUE_HOUR = 4

const ISSUE_MINUTE = 0

export const issueInvoicesToday = async () => {
  const count = await issueDueInvoices()
  if (count > 0) console.log(`Issued ${count} invoices`)
}

/** Safe on several server instances: an invoice is identified by its student, course and period, so a second run issues nothing */
export const paymentJobs: Job[] = [{ name: 'issueInvoices', run: issueInvoicesToday, schedule: { kind: 'daily', hour: ISSUE_HOUR, minute: ISSUE_MINUTE, runOnStart: true } }]
