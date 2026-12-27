import { ArrowRight, GraduationCap, HeartHandshake, School, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { DEMO_ROLES } from '@shigjetademy/shared/auth'
import type { DemoRole } from '@shigjetademy/shared/auth'
import { PageHeader } from '#/components/PageHeader'
import { getErrorMessage } from '#/lib/error-message'
import { useMessages } from '#/lib/i18n'
import { useTitle } from '#/lib/use-title'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { useOpenDemo } from '../hooks/use-open-demo'
import { demoPageMessages } from './demo-page.messages'

const ROLE_ICONS = { owner: School, lecturer: GraduationCap, student: UserRound, guardian: HeartHandshake } as const satisfies Record<DemoRole, LucideIcon>

/** The live demo's front door: the visitor picks a role and lands in the demo school's dashboard as it */
export function DemoPage() {
  const m = useMessages(demoPageMessages)
  useTitle(m.pageTitle)
  const auth = useAuth()
  const navigate = useNavigate()
  const openDemo = useOpenDemo()
  const signedInName = auth.status === 'authenticated' && !auth.user.is_demo ? `${auth.user.first_name} ${auth.user.last_name}` : null

  const handleOpen = (role: DemoRole) => {
    openDemo.mutate(role, { onSuccess: () => void navigate({ to: '/dashboard' }) })
  }

  return (
    <>
      <PageHeader
        id="demo-page-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />

      <section className="section shell pb-[clamp(96px,13vw,160px)]" aria-labelledby="demo-roles-title">
        <h2 id="demo-roles-title" className="text-[clamp(1.4rem,2.2vw,1.8rem)] font-[650] tracking-[-0.02em]">
          {m.rolesTitle}
        </h2>
        <p className="mt-2 max-w-[60ch] text-ink-2">{m.readOnly}</p>
        {signedInName ? <p className="mt-2 text-ink-3">{m.signedInNote(signedInName)}</p> : null}

        <ul className="mt-8 grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1">
          {DEMO_ROLES.map((role) => {
            const Icon = ROLE_ICONS[role]
            const isOpening = openDemo.isPending && openDemo.variables === role
            return (
              <li key={role}>
                <button
                  type="button"
                  disabled={openDemo.isPending}
                  onClick={() => handleOpen(role)}
                  className="group flex h-full w-full flex-col gap-3 rounded-card border border-rule bg-white p-6 text-left text-ink transition-[border-color,box-shadow,translate] duration-200 ease-out hover:-translate-y-0.5 hover:border-rule-strong hover:shadow-card focus-visible:outline-2 focus-visible:outline-green-deep disabled:cursor-wait disabled:opacity-70"
                >
                  <span className="grid size-12 place-items-center rounded-[14px] bg-green-wash text-green-deep" aria-hidden="true">
                    <Icon size={22} strokeWidth={1.9} />
                  </span>
                  <strong className="font-display text-[1.25rem] font-[650] tracking-[-0.015em]">{m.roles[role].name}</strong>
                  <span className="flex-1 text-ink-2">{m.roles[role].text}</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-green-deep">
                    {isOpening ? m.opening : m.open}
                    <ArrowRight size={16} strokeWidth={2.2} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        {openDemo.isError ? (
          <p role="alert" className="mt-6 text-coral-deep">
            {getErrorMessage(openDemo.error)}
          </p>
        ) : null}
      </section>
    </>
  )
}
