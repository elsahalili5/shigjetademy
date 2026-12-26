import 'dotenv/config'
import { app } from './app.ts'
import { prisma } from '@lib/prisma.ts'
import { startScheduler } from '@lib/scheduler.ts'
import { attendanceJobs } from '@modules/attendance/attendance-jobs.ts'
import { authJobs } from '@modules/auth/auth-jobs.ts'
import { notificationJobs } from '@modules/notifications/notification-jobs.ts'
import { paymentJobs } from '@modules/payments/payment-jobs.ts'

const PORT = process.env.PORT || 3001

/** Backstop for a shutdown that hangs on a busy connection or the database */
const FORCE_EXIT_AFTER_MS = 10_000

const server = app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`)
})

const scheduler = startScheduler({ jobs: [...attendanceJobs, ...authJobs, ...notificationJobs, ...paymentJobs] })

const handleShutdown = () => {
  scheduler.stop()
  setTimeout(() => process.exit(1), FORCE_EXIT_AFTER_MS).unref()
  server.close((closeError) => {
    if (closeError) console.error(closeError)
    prisma
      .$disconnect()
      .catch((error: unknown) => console.error(error))
      .finally(() => process.exit(closeError ? 1 : 0))
  })
  server.closeIdleConnections()
}

process.on('SIGTERM', handleShutdown)
process.on('SIGINT', handleShutdown)
