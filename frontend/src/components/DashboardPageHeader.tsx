import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { LanguageSwitch } from '#/components/LanguageSwitch'
import { NotificationBell } from '#/modules/notifications/components/notification-bell'

export interface DashboardPageHeaderBackTo {
  to: string
  label: string
  /** Search params to return with, like the filters picked on that page */
  search?: Record<string, string>
}

interface DashboardPageHeaderProps {
  icon: LucideIcon
  title: string
  subtitle: ReactNode
  /** A link to the page this one drills down from, shown above the title on the left */
  backTo?: DashboardPageHeaderBackTo
  children?: ReactNode
}

/** Icon, title, and the language switch with the bell, on one row: the title in the middle and the bell at the right end of the title's line, on every screen size */
export const HEADER_GRID_CLASS = 'grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-start gap-x-3.5 max-[640px]:grid-cols-[auto_minmax(0,1fr)_auto]'

export const HEADER_TITLE_CLASS = 'col-start-2 row-start-1 self-center font-display text-[clamp(1.7rem,2.6vw,2.3rem)] leading-[1.05] font-[680] tracking-[-0.03em] [overflow-wrap:anywhere] max-[640px]:text-[1.45rem]'

export const HEADER_SUBTITLE_CLASS = 'col-start-2 col-end-[-1] row-start-2 mt-1.5 text-ink-2'

export const HEADER_BELL_CLASS = 'col-start-4 row-start-1 flex items-center gap-2 self-center print:hidden max-[640px]:col-start-3'

/** The page's own actions: beside the bell on wide screens, on their own row under the title on phones */
const HEADER_ACTIONS_CLASS =
  'col-start-3 row-start-1 flex flex-wrap items-center gap-3 self-center print:hidden max-[640px]:col-span-full max-[640px]:col-start-1 max-[640px]:row-start-3 max-[640px]:mt-4'

/** The top of a dashboard page: icon, title with the notification bell on the same line, one line about it under the title, the page's main action, and an optional back link */
export function DashboardPageHeader({ icon: Icon, title, subtitle, backTo, children }: DashboardPageHeaderProps) {
  return (
    <header className="bg-linear-to-b from-green-wash to-white px-[clamp(20px,3.4vw,44px)] pt-[clamp(24px,3.4vw,40px)] pb-6">
      <div className={HEADER_GRID_CLASS}>
        <span
          className="row-start-1 grid size-10 flex-none place-items-center self-center rounded-xl bg-white text-green-deep shadow-[0_1px_2px_rgba(22,34,46,0.06),0_6px_14px_-8px_rgba(22,34,46,0.28)]"
          aria-hidden="true"
        >
          <Icon size={20} strokeWidth={1.8} />
        </span>
        <h1 className={HEADER_TITLE_CLASS}>{title}</h1>
        {children ? <div className={HEADER_ACTIONS_CLASS}>{children}</div> : null}
        <div className={HEADER_BELL_CLASS}>
          <LanguageSwitch variant="header" />
          <NotificationBell />
        </div>
        <p className={HEADER_SUBTITLE_CLASS}>{subtitle}</p>
      </div>
      {backTo ? (
        <Link className="button button--ghost mt-4 min-h-11 px-4 text-base print:hidden" to={backTo.to} search={backTo.search}>
          <ArrowLeft size={17} strokeWidth={2.2} aria-hidden="true" />
          {backTo.label}
        </Link>
      ) : null}
    </header>
  )
}
