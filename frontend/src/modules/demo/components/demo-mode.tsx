import { useEffect, useRef } from 'react'
import { ArrowRight, Eye } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { DEMO_READ_ONLY_EVENT } from '#/api/demo-read-only'
import { FormDialog } from '#/components/FormDialog'
import { useMessages } from '#/lib/i18n'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { demoModeMessages } from './demo-mode.messages'

/** For a demo login: a strip across the top that says so, and a dialog each time a change is refused, both pointing to sign-up */
export function DemoMode() {
  const m = useMessages(demoModeMessages)
  const auth = useAuth()
  const navigate = useNavigate()
  const membership = useActiveMembership()
  const dialogRef = useRef<HTMLDialogElement>(null)

  // The server refuses every change a demo login makes; each refusal opens the dialog
  useEffect(() => {
    const handleRefused = () => {
      if (!dialogRef.current?.open) dialogRef.current?.showModal()
    }
    window.addEventListener(DEMO_READ_ONLY_EVENT, handleRefused)
    return () => window.removeEventListener(DEMO_READ_ONLY_EVENT, handleRefused)
  }, [])

  const handleClose = () => dialogRef.current?.close()

  const handleCreateAccount = async () => {
    dialogRef.current?.close()
    await auth.logout()
    await navigate({ to: '/signup' })
  }

  if (!auth.user?.is_demo) return null
  const role = membership ? m.roles[membership.role] : m.roles.OWNER

  return (
    <>
      <div role="status" className="flex flex-none items-center gap-3 bg-green-wash px-4 py-1.5 text-[0.9rem] text-ink print:hidden">
        <Eye size={16} strokeWidth={2} className="flex-none text-green-deep" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate max-[640px]:hidden">{m.bar(role)}</span>
        <span className="min-w-0 flex-1 truncate min-[641px]:hidden">{m.barShort}</span>
        <Link to="/live-demo" className="flex-none rounded-full px-2.5 py-1.5 font-semibold text-ink-2 no-underline hover:text-ink max-[420px]:hidden">
          {m.switchRole}
        </Link>
        <button type="button" onClick={() => void handleCreateAccount()} className="button button--primary min-h-8 flex-none px-3.5 py-1 text-[0.88rem] whitespace-nowrap">
          {m.createAccount}
        </button>
      </div>

      <FormDialog dialogRef={dialogRef} title={m.noticeTitle} subtitle={m.noticeText} onClose={handleClose}>
        <div className="grid gap-5 px-6 pt-5 pb-6">
          <p className="text-ink-2">{m.noticeCta}</p>
          <div className="flex flex-wrap justify-end gap-2.5">
            <button type="button" className="button button--ghost" onClick={handleClose}>
              {m.keepExploring}
            </button>
            <button type="button" className="button button--primary" onClick={() => void handleCreateAccount()}>
              {m.createAccount}
              <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </FormDialog>
    </>
  )
}
