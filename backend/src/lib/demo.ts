// The demo school the website opens for visitors. Its logins see everything and change nothing, so it looks the same for everyone.
import type { Request } from 'express'
import { DEMO_EMAIL_DOMAIN } from '@shigjetademy/shared/auth'
import type { DemoRole } from '@shigjetademy/shared/auth'

/** The demo login for each role the website offers */
export const DEMO_LOGIN_EMAILS = {
  owner: `owner@${DEMO_EMAIL_DOMAIN}`,
  lecturer: `lecturer@${DEMO_EMAIL_DOMAIN}`,
  student: `student@${DEMO_EMAIL_DOMAIN}`,
  guardian: `parent@${DEMO_EMAIL_DOMAIN}`,
} as const satisfies Record<DemoRole, string>

export const DEMO_READ_ONLY_MESSAGE = 'This is the demo school, so changes are switched off. Create your account to do this for your own school.'

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// Writes that only keep the visitor's own view tidy, and change nothing anyone else sees
const ALLOWED_DEMO_WRITES = [/\/notifications\/read-all$/, /\/notifications\/[^/]+\/read$/]

/** Whether a demo login may make this request: reading anything, and marking its own notifications read */
export const isAllowedForDemo = (req: Pick<Request, 'method' | 'originalUrl'>) => {
  if (READ_METHODS.has(req.method)) return true
  const path = req.originalUrl.split('?')[0] ?? ''
  return ALLOWED_DEMO_WRITES.some((pattern) => pattern.test(path))
}
