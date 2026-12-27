import { useRef } from 'react'
import type { CSSProperties } from 'react'
import {
  Award,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileQuestion,
  GraduationCap,
  Heart,
  Layers,
  Presentation,
  Settings2,
  TrendingUp,
  UserPlus,
  UserRound,
  School,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '#/components/PageHeader'
import { usePinnedTrack } from '#/hooks/usePinnedTrack'
import { useTitle } from '#/lib/use-title'
import { Link, createFileRoute } from '@tanstack/react-router'
import type { DemoRole } from '@shigjetademy/shared/auth'
import { moduleBySlug } from '#/lib/modules'
import type { Module, ModuleSlug } from '#/lib/modules'
import { translateNav } from '#/lib/nav-labels'
import { OWNER_NAV_SECTIONS } from '#/lib/owner-navigation'
import { TryDemoButton } from '#/modules/demo/components/try-demo-button'
import { useMessages } from '#/lib/i18n'
import { solutionsMessages } from './-solutions.messages'

export const Route = createFileRoute('/(app)/solutions')({
  component: SolutionsPage,
})

// Palette tones: bright fill (on navy), deep ink (on light), wash (light ground)
const TONES = {
  green: { fill: 'var(--green)', ink: 'var(--green-deep)', wash: 'var(--green-wash)' },
  kraft: { fill: 'var(--kraft)', ink: 'var(--kraft-ink)', wash: 'var(--kraft-wash)' },
  coral: { fill: 'var(--coral)', ink: 'var(--coral-deep)', wash: 'var(--coral-wash)' },
  slate: { fill: 'var(--on-navy-2)', ink: 'var(--ink-2)', wash: '#dfe6ee' },
}
type Tone = keyof typeof TONES

const toneVars = (t: Tone, n = 0) =>
  ({ '--i': n, '--tone': TONES[t].fill, '--tone-ink': TONES[t].ink, '--tone-wash': TONES[t].wash }) as CSSProperties

/* ---------- Content ---------- */

type CapId = 'courses' | 'attendance' | 'grades' | 'materials' | 'tests' | 'payments' | 'performance'

const CAP_LOOKS: Record<CapId, { icon: LucideIcon; tone: Tone }> = {
  courses: { icon: Layers, tone: 'kraft' },
  attendance: { icon: ClipboardCheck, tone: 'green' },
  grades: { icon: Award, tone: 'slate' },
  materials: { icon: BookOpen, tone: 'coral' },
  tests: { icon: FileQuestion, tone: 'kraft' },
  payments: { icon: Wallet, tone: 'green' },
  performance: { icon: TrendingUp, tone: 'coral' },
}

type SolutionsMessages = (typeof solutionsMessages)['en']

const getCaps = (m: SolutionsMessages) =>
  Object.fromEntries((Object.keys(CAP_LOOKS) as CapId[]).map((id) => [id, { ...CAP_LOOKS[id], label: m.caps[id] }])) as Record<CapId, { icon: LucideIcon; label: string; tone: Tone }>

type RoleId = 'owner' | 'teacher' | 'student' | 'parent'

const DAY_SHAPES: {
  id: RoleId
  /** The live demo login this role opens */
  demoRole: DemoRole
  icon: LucideIcon
  look: 'navy' | Tone
  moments: { time: string; cap: CapId }[]
}[] = [
  { id: 'owner', demoRole: 'owner', icon: Building2, look: 'navy', moments: [{ time: '08:00', cap: 'performance' }, { time: '10:30', cap: 'courses' }, { time: '13:00', cap: 'payments' }, { time: '17:00', cap: 'attendance' }] },
  { id: 'teacher', demoRole: 'lecturer', icon: Presentation, look: 'green', moments: [{ time: '08:45', cap: 'courses' }, { time: '09:05', cap: 'attendance' }, { time: '11:00', cap: 'materials' }, { time: '15:15', cap: 'tests' }] },
  { id: 'student', demoRole: 'student', icon: GraduationCap, look: 'kraft', moments: [{ time: '08:30', cap: 'courses' }, { time: '12:00', cap: 'materials' }, { time: '16:00', cap: 'tests' }, { time: '19:00', cap: 'grades' }] },
  { id: 'parent', demoRole: 'guardian', icon: Heart, look: 'coral', moments: [{ time: '09:10', cap: 'attendance' }, { time: '13:00', cap: 'payments' }, { time: '18:00', cap: 'grades' }, { time: '20:30', cap: 'performance' }] },
]

const getDays = (m: SolutionsMessages) =>
  DAY_SHAPES.map((day, n) => {
    const copy = m.days[n]
    return { ...day, role: copy?.role ?? '', title: copy?.title ?? '', body: copy?.body ?? '', moments: day.moments.map((moment, k) => ({ ...moment, text: copy?.moments[k] ?? '' })) }
  })

const STEP_LOOKS: { icon: LucideIcon; tone: Tone }[] = [
  { icon: Settings2, tone: 'kraft' },
  { icon: UserPlus, tone: 'green' },
  { icon: Presentation, tone: 'slate' },
  { icon: GraduationCap, tone: 'coral' },
  { icon: Wallet, tone: 'green' },
]

// Each day card's ground: navy for owners, a palette wash for the others. --day-* colour the content.
const LOOKS = {
  navy: '[--day-ink:var(--white)] [--day-sub:var(--on-navy-2)] [--day-rule:rgba(231,238,243,0.14)] bg-navy bg-[radial-gradient(70%_70%_at_0%_100%,rgba(220,181,127,0.18),transparent_70%)]',
  green: '[--day-ink:var(--ink)] [--day-sub:var(--ink-2)] [--day-rule:var(--rule)] bg-green-wash',
  kraft: '[--day-ink:var(--ink)] [--day-sub:var(--ink-2)] [--day-rule:var(--rule)] bg-kraft-wash',
  coral: '[--day-ink:var(--ink)] [--day-sub:var(--ink-2)] [--day-rule:var(--rule)] bg-coral-wash',
  slate: '[--day-ink:var(--ink)] [--day-sub:var(--ink-2)] [--day-rule:var(--rule)] bg-haze',
} as Record<string, string>

// Each kind of organization, with the modules it leans on most; the copy is in the same order in the messages
const TYPE_LOOKS: { icon: LucideIcon; tone: Tone; modules: ModuleSlug[] }[] = [
  { icon: School, tone: 'green', modules: ['academic-periods', 'schedule', 'attendance', 'grades'] },
  { icon: GraduationCap, tone: 'kraft', modules: ['groups', 'payments', 'tests', 'performance'] },
  { icon: Presentation, tone: 'coral', modules: ['courses', 'materials', 'assignments', 'attendance'] },
  { icon: UserRound, tone: 'slate', modules: ['groups', 'materials', 'assignments', 'payments'] },
]

/** The modules grouped as the owner's dashboard sidebar groups them, so the page and the product read the same */
const getModuleSections = () =>
  OWNER_NAV_SECTIONS.map((section) => ({
    title: translateNav(section.title),
    modules: section.items
      .map((item): Module | undefined => {
        switch (item.kind) {
          case 'page':
            return moduleBySlug(item.to.replace('/dashboard/', ''))
          case 'module':
            return moduleBySlug(item.slug)
          case 'communication':
            return moduleBySlug('messages')
          default: {
            const unknown: never = item
            throw new Error(`Unknown sidebar item: ${String(unknown)}`)
          }
        }
      })
      .filter((mod): mod is Module => !!mod),
  })).filter((section) => section.modules.length > 0)

/* ---------- Page ---------- */

function SolutionsPage() {
  const m = useMessages(solutionsMessages)
  const MODULE_SECTIONS = getModuleSections()
  const moduleCount = MODULE_SECTIONS.reduce((total, section) => total + section.modules.length, 0)
  const STEPS = STEP_LOOKS.map((step, n) => ({ ...step, title: m.steps[n]?.title ?? '', body: m.steps[n]?.body ?? '' }))
  useTitle(m.pageTitle)
  return (
    <>
      <PageHeader
        id="solutions-page-title"
        title={
          <>
            <span className="min-[760px]:whitespace-nowrap">{m.titleStart}</span> <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />


      <OrganizationTypes />

      <RoleDays />

      <section className="section shell pb-[clamp(96px,13vw,160px)]" aria-labelledby="index-title">
        <div className="section-head" data-reveal>
          <h2 id="index-title">{m.indexTitle(moduleCount)}</h2>
          <p>{m.indexIntro}</p>
        </div>
        <div className="grid grid-cols-4 gap-4 max-[1080px]:grid-cols-2 max-[600px]:grid-cols-1" data-reveal>
          {MODULE_SECTIONS.map((section) => (
            <div key={section.title} className="rounded-[20px] bg-white p-3 shadow-[0_1px_2px_rgba(20,42,61,0.06),0_20px_40px_-28px_rgba(20,42,61,0.35)]">
              <h3 className="px-2.5 pt-1.5 pb-2 font-data text-[0.78rem] tracking-[0.07em] text-ink-3 uppercase">{section.title}</h3>
              <ul className="grid gap-0.5">
                {section.modules.map((mod) => (
                  <li key={mod.slug}>
                    <Link
                      to="/platform/$slug"
                      params={{ slug: mod.slug }}
                      className="group flex items-center gap-3 rounded-xl px-2.5 py-2 text-ink no-underline transition-colors duration-150 hover:bg-mist"
                    >
                      <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-green-wash text-green-deep transition-colors duration-150 group-hover:bg-green-deep group-hover:text-white" aria-hidden="true">
                        <mod.icon size={17} strokeWidth={1.9} />
                      </span>
                      <span className="font-semibold">{mod.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* How it works: a navy closing panel with a five-step path */}
      <section
        data-flush-end
        className="mx-(--frame) [--edge:var(--gutter)] rounded-panel bg-navy bg-[radial-gradient(60%_80%_at_10%_100%,rgba(220,181,127,0.14),transparent_70%)] py-[clamp(80px,10vw,128px)] text-on-navy"
        id="how"
        aria-labelledby="how-title"
      >
        <div className="shell">
          <div className="mb-[clamp(48px,6vw,80px)] grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-end gap-[clamp(20px,4vw,64px)] max-[1080px]:grid-cols-1" data-reveal>
            <h2 id="how-title" className="text-[clamp(2rem,3.8vw,3.4rem)] font-[680] tracking-[-0.032em] text-white">{m.howTitle}</h2>
            <p className="max-w-[44ch] text-on-navy-2">{m.howIntro}</p>
          </div>
          {/* The path: a hairline through the nodes (ending on the last node's centre), drawn in once */}
          <ol
            className="relative grid grid-cols-5 gap-(--step-gap) [--node:52px] [--step-gap:clamp(16px,2vw,28px)] before:absolute before:top-[calc(var(--node)/2)] before:right-[calc((100%-4*var(--step-gap))/5-var(--node)/2)] before:left-[calc(var(--node)/2)] before:h-0.5 before:origin-left before:bg-linear-to-r before:from-kraft before:via-green before:to-coral before:opacity-55 before:content-[''] motion-safe:[.motion_&]:before:scale-x-0 motion-safe:[.motion_&]:before:transition-transform motion-safe:[.motion_&]:before:delay-150 motion-safe:[.motion_&]:before:duration-[1100ms] motion-safe:[.motion_&]:before:ease-in-out motion-safe:[.motion_&]:data-inview:before:scale-x-100 max-[1080px]:grid-cols-1 max-[1080px]:gap-7 max-[1080px]:before:top-[calc(var(--node)/2)] max-[1080px]:before:right-auto max-[1080px]:before:bottom-[calc(var(--node)/2)] max-[1080px]:before:left-[calc(var(--node)/2-1px)] max-[1080px]:before:h-auto max-[1080px]:before:w-0.5 max-[1080px]:before:origin-top max-[1080px]:before:bg-linear-to-b max-[1080px]:motion-safe:[.motion_&]:before:scale-x-100 max-[1080px]:motion-safe:[.motion_&]:before:scale-y-0 max-[1080px]:motion-safe:[.motion_&]:data-inview:before:scale-y-100"
            data-reveal
          >
            {STEPS.map(({ icon: Icon, title, body, tone }, n) => (
              <li
                key={title}
                style={toneVars(tone, n)}
                className="relative grid content-start gap-2.5 motion-safe:[.motion_&]:translate-y-3 motion-safe:[.motion_&]:opacity-0 motion-safe:[.motion_&]:transition-[opacity,translate] motion-safe:[.motion_&]:duration-500 motion-safe:[.motion_&]:ease-out motion-safe:[.motion_&]:[transition-delay:calc(var(--i)*180ms+200ms)] motion-safe:[.motion_[data-inview]_&]:translate-y-0 motion-safe:[.motion_[data-inview]_&]:opacity-100 max-[1080px]:grid-cols-[var(--node)_minmax(0,1fr)] max-[1080px]:gap-x-5 max-[1080px]:gap-y-1.5"
              >
                <span
                  className="mb-2.5 grid size-(--node) place-items-center rounded-2xl bg-(--tone) text-navy shadow-[0_0_0_6px_var(--navy),0_14px_28px_-14px_rgba(0,0,0,0.6)] max-[1080px]:row-span-3 max-[1080px]:mb-0"
                  aria-hidden="true"
                >
                  <Icon size={20} strokeWidth={1.9} />
                </span>
                <span className="tabular font-data text-[0.785rem] text-(--tone)" aria-hidden="true">
                  {m.step(n + 1)}
                </span>
                <h3 className="text-[1.2rem] font-[650] tracking-[-0.02em] text-white">{title}</h3>
                <p className="text-[1.032rem] text-on-navy-2">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}

/* ---------- Who it is for: one card per kind of organization ---------- */

function OrganizationTypes() {
  const m = useMessages(solutionsMessages)
  return (
    <section className="section shell pb-[clamp(80px,10vw,128px)]" aria-labelledby="types-title">
      <div className="section-head" data-reveal>
        <h2 id="types-title">{m.typesTitle}</h2>
        <p>{m.typesIntro}</p>
      </div>
      <ul className="border-b border-rule" data-reveal>
        {TYPE_LOOKS.map((look, n) => {
          const copy = m.types[n]
          if (!copy) return null
          const modules = look.modules.map(moduleBySlug).filter((mod): mod is Module => !!mod)
          return (
            <li
              key={copy.name}
              style={toneVars(look.tone, n)}
              className="group/type relative grid grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)] items-start gap-x-[clamp(24px,4vw,64px)] gap-y-4 border-t border-rule px-[clamp(4px,1.5vw,24px)] py-[clamp(28px,3.4vw,44px)] transition-colors duration-300 ease-out hover:bg-[color-mix(in_srgb,var(--tone-wash)_55%,transparent)] max-[1000px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-[640px]:grid-cols-1"
            >
              <h3 className="flex items-center gap-4 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.05] font-[680] tracking-[-0.03em] max-[1000px]:col-span-full">
                <span
                  className="grid size-[clamp(48px,4vw,56px)] flex-none place-items-center rounded-2xl bg-(--tone-wash) text-(--tone-ink) transition-[background-color,color,rotate] duration-300 ease-out group-hover/type:-rotate-6 group-hover/type:bg-(--tone) group-hover/type:text-navy motion-reduce:group-hover/type:rotate-0"
                  aria-hidden="true"
                >
                  <look.icon size={24} strokeWidth={1.8} />
                </span>
                {copy.name}
              </h3>
              <p className="max-w-[52ch] pt-1 text-[1.06rem] text-ink-2">{copy.text}</p>
              <div className="pt-1">
                <p className="mb-2.5 text-[0.85rem] font-[650] text-ink-3">{m.mostUsed}</p>
                <ul className="grid gap-1.5">
                  {modules.map((mod) => (
                    <li key={mod.slug}>
                      <Link
                        to="/platform/$slug"
                        params={{ slug: mod.slug }}
                        className="group/mod inline-flex items-center gap-2.5 font-semibold text-ink no-underline decoration-(--tone) decoration-2 underline-offset-4 hover:underline"
                      >
                        <span className="grid size-7 flex-none place-items-center rounded-lg bg-(--tone-wash) text-(--tone-ink) transition-colors duration-200 group-hover/mod:bg-(--tone) group-hover/mod:text-navy" aria-hidden="true">
                          <mod.icon size={14} strokeWidth={2.1} />
                        </span>
                        {mod.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------- Signature: four days, pinned and scrolled sideways ---------- */

function RoleDays() {
  const m = useMessages(solutionsMessages)
  const CAPS = getCaps(m)
  const DAYS = getDays(m)
  const section = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const last = useRef(-1)

  // The active day is written straight to the DOM in the scroll frame: no re-render per step
  // Active = the day whose centre sits closest to the middle of the screen
  const pinned = usePinnedTrack(section, track, (progress) => {
    const row = track.current
    if (!row) return
    const x = progress * Math.max(0, row.scrollWidth - window.innerWidth)
    const mid = window.innerWidth / 2
    let next = 0
    let best = Infinity
    row.querySelectorAll<HTMLElement>('[data-day]').forEach((el, n) => {
      const d = Math.abs(el.offsetLeft - x + el.offsetWidth / 2 - mid)
      if (d < best) {
        best = d
        next = n
      }
    })
    if (next === last.current) return
    last.current = next
    track.current?.querySelectorAll<HTMLElement>('[data-day]').forEach((el, n) => el.toggleAttribute('data-active', n === next))
    tabs.current?.querySelectorAll<HTMLElement>('button').forEach((el, n) => el.setAttribute('aria-current', String(n === next)))
  })

  const jumpTo = (n: number) => {
    const el = section.current
    if (!el) return
    if (!pinned) {
      track.current?.children[n]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })
      return
    }
    const runway = el.offsetHeight - window.innerHeight
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + runway * ((n + 0.5) / DAYS.length), behavior: 'smooth' })
  }

  return (
    <section
      ref={section}
      className="group/days band-white relative py-[clamp(80px,10vw,128px)] data-pinned:h-[calc(100svh+var(--track-distance,0px))] data-pinned:py-0"
      data-pinned={pinned || undefined}
      aria-labelledby="days-title"
    >
      <div className="flex flex-col justify-center gap-[clamp(24px,3.5vh,44px)] group-data-pinned/days:sticky group-data-pinned/days:top-0 group-data-pinned/days:h-svh group-data-pinned/days:overflow-hidden group-data-pinned/days:pt-[calc(var(--nav-h)+var(--frame))]">
        <div className="shell flex w-full flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h2 id="days-title" className="text-[clamp(2rem,3.8vw,3.4rem)] font-[680] tracking-[-0.032em]">{m.daysTitle}</h2>
            <p className="mt-3 max-w-[46ch] text-ink-2">{m.daysIntro}</p>
          </div>
          {/* Role tabs: show where you are, and jump */}
          <div ref={tabs} className="flex flex-wrap gap-1 rounded-full bg-haze p-1 max-[640px]:hidden" role="group" aria-label={m.jump}>
            {DAYS.map((d, n) => (
              <button
                key={d.id}
                type="button"
                aria-current={n === 0}
                onClick={() => jumpTo(n)}
                className="rounded-full bg-transparent px-4 py-[9px] text-[1.009rem] font-semibold text-ink-2 transition-[background-color,color,box-shadow,scale] duration-[220ms] ease-out hover:text-ink active:scale-[0.96] aria-[current=true]:bg-white aria-[current=true]:text-ink aria-[current=true]:shadow-[0_1px_2px_rgba(20,42,61,0.1),0_6px_14px_-8px_rgba(20,42,61,0.35)]"
              >
                {d.role}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={track}
          className="flex snap-x snap-mandatory scroll-px-(--inset) gap-[clamp(16px,2vw,24px)] overflow-x-auto px-(--inset) [--inset:max(var(--edge),calc((100vw-var(--max))/2+var(--edge)))] [scrollbar-width:none] group-data-pinned/days:w-max group-data-pinned/days:overflow-visible group-data-pinned/days:will-change-transform [&::-webkit-scrollbar]:hidden"
        >
          {DAYS.map((d, n) => {
            const Icon = d.icon
            return (
              <article
                key={d.id}
                // One day: intro on the left, the timeline of moments on the right. While pinned, waiting
                // days keep their colour but their content steps back; the active day's moments step through.
                className={`group/day grid min-h-[clamp(380px,54vh,500px)] w-[min(86vw,860px)] flex-none snap-start grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-[clamp(20px,3vw,48px)] rounded-[28px] p-[clamp(24px,3.2vw,44px)] text-(--day-ink) transition-[scale] duration-500 ease-out motion-safe:*:transition-opacity motion-safe:*:duration-[400ms] motion-safe:group-data-pinned/days:not-data-active:scale-[0.97] motion-safe:group-data-pinned/days:not-data-active:*:opacity-40 max-[860px]:min-h-0 max-[860px]:w-[min(84vw,520px)] max-[860px]:grid-cols-1 ${LOOKS[d.look]}`}
                data-day
                data-active={!pinned || n === 0 || undefined}
                aria-labelledby={`day-${d.id}`}
              >
                <div className="flex flex-col gap-3">
                  <span
                    className={`mb-auto grid size-[52px] place-items-center rounded-2xl text-navy shadow-[0_1px_2px_rgba(20,42,61,0.08)] max-[860px]:mb-0 ${d.look === 'navy' ? 'bg-kraft' : 'bg-white'}`}
                    aria-hidden="true"
                  >
                    <Icon size={22} strokeWidth={1.9} />
                  </span>
                  <p className="mt-8 text-[0.965rem] font-[650] text-(--day-sub) max-[860px]:mt-2">{d.role}</p>
                  <h3 id={`day-${d.id}`} className="text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.05] font-[680] tracking-[-0.03em] text-(--day-ink)">{d.title}</h3>
                  <p className="max-w-[34ch] text-(--day-sub) max-[640px]:hidden">{d.body}</p>
                  <TryDemoButton
                    role={d.demoRole}
                    label={m.tryAs(m.tryRoles[d.id])}
                    className={`button mt-3 min-h-11 self-start px-4.5 text-[0.98rem] ${d.look === 'navy' ? 'bg-green text-navy hover:bg-[#2bc29b]' : 'bg-navy text-white hover:bg-navy-2'}`}
                  />
                </div>
                {/* Moments: time, what happens, and the capability in use */}
                <ol className="grid content-center" aria-label={m.dayOf(d.role)}>
                  {d.moments.map((moment, k) => {
                    const cap = CAPS[moment.cap]
                    const CapIcon = cap.icon
                    return (
                      <li
                        key={moment.time}
                        style={toneVars(cap.tone, k)}
                        className="grid grid-cols-[3.4rem_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 border-t border-(--day-rule) py-4 last:border-b motion-safe:group-data-pinned/days:transition-[opacity,translate] motion-safe:group-data-pinned/days:duration-[420ms] motion-safe:group-data-pinned/days:ease-out motion-safe:group-data-pinned/days:[transition-delay:calc(var(--i)*90ms+120ms)] motion-safe:group-data-pinned/days:group-not-data-active/day:translate-x-3.5 motion-safe:group-data-pinned/days:group-not-data-active/day:opacity-0 motion-safe:group-data-pinned/days:group-not-data-active/day:delay-0 max-[860px]:py-[11px]"
                      >
                        <time className="tabular row-span-2 pt-0.5 font-data text-[0.875rem] text-(--day-sub)">{moment.time}</time>
                        <span className="leading-[1.35] font-semibold">{moment.text}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 justify-self-start rounded-full px-2.5 py-[3px] text-[0.83rem] font-[650] ${d.look === 'navy' ? 'bg-[color-mix(in_srgb,var(--tone)_18%,transparent)] text-(--tone)' : 'bg-white text-(--tone-ink)'}`}
                        >
                          <CapIcon size={13} strokeWidth={2.2} aria-hidden="true" />
                          {cap.label}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
