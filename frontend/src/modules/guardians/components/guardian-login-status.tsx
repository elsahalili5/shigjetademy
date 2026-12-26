import type { Guardian } from '@shigjetademy/shared/guardians'
import { useFormatDate } from '#/lib/use-format-date'
import { useMessages } from '#/lib/i18n'
import { guardianLoginStatusMessages } from './guardian-login-status.messages'

const CHIP_CLASS = 'inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[0.87rem] font-semibold'

interface GuardianLoginStatusProps {
  guardian: Guardian
}

/** No login, Invited (to which email, until when) or Has login */
export function GuardianLoginStatus({ guardian }: GuardianLoginStatusProps) {
  const m = useMessages(guardianLoginStatusMessages)
  const formatDate = useFormatDate()
  switch (guardian.login_status) {
    case 'NONE':
      return <span className="text-ink-3">{m.noLogin}</span>
    case 'INVITED':
      return (
        <span className="grid gap-0.5 leading-tight">
          <span className={`${CHIP_CLASS} bg-kraft-wash text-kraft-ink`}>{m.invited}</span>
          {guardian.invitation ? (
            <span className="text-[0.88rem] break-all text-ink-3">
              {guardian.invitation.email} · until {formatDate(guardian.invitation.expires_at)}
            </span>
          ) : null}
        </span>
      )
    case 'LINKED':
      return <span className={`${CHIP_CLASS} bg-green-wash text-green-deep`}>{m.hasLogin}</span>
    default: {
      const unknown: never = guardian.login_status
      throw new Error(`Unknown login status: ${String(unknown)}`)
    }
  }
}
