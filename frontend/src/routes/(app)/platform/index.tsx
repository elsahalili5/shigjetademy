import { useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { ArrowRight, Check, MonitorPlay } from 'lucide-react'
import { PageHeader } from '#/components/PageHeader'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useTitle } from '#/lib/use-title'
import { MODULES, moduleBySlug } from '#/lib/modules'
import type { Module } from '#/lib/modules'
import { useMessages } from '#/lib/i18n'
import { platformPageMessages } from './-index.messages'

export const Route = createFileRoute('/(app)/platform/')({
  component: PlatformPage,
})

// Each module takes a tone from the palette, cycling in sidebar order
const TONES = [
  { fill: 'var(--green)', ink: 'var(--green-deep)', wash: 'var(--green-wash)' },
  { fill: 'var(--kraft)', ink: 'var(--kraft-ink)', wash: 'var(--kraft-wash)' },
  { fill: 'var(--coral)', ink: 'var(--coral-deep)', wash: 'var(--coral-wash)' },
]
const tone = (n: number) => {
  const t = TONES[n % TONES.length]
  return { '--tone': t.fill, '--tone-ink': t.ink, '--tone-wash': t.wash } as CSSProperties
}

function PlatformPage() {
  const m = useMessages(platformPageMessages)
  useTitle(m.pageTitle)
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (e: KeyboardEvent) => {
    const step =
      e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (active + step + MODULES.length) % MODULES.length
    setActive(next)
    tabs.current[next]?.focus()
  }

  const mod = MODULES[active]

  return (
    <>
      <PageHeader
        id="platform-page-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      >
        <div className="flex flex-col items-center gap-3">
          <Link
            className="button group relative min-h-14 gap-2.5 bg-green px-7 text-[1.12rem] font-bold text-navy shadow-[0_0_0_6px_rgba(31,176,139,0.18),0_18px_40px_-14px_rgba(31,176,139,0.7)] transition-[background-color,box-shadow,scale] duration-200 ease-out hover:bg-[#2bc29b] hover:shadow-[0_0_0_9px_rgba(31,176,139,0.22),0_22px_44px_-14px_rgba(31,176,139,0.8)] active:scale-[0.97] motion-reduce:transition-none"
            to="/live-demo"
          >
            <MonitorPlay size={20} strokeWidth={2.1} aria-hidden="true" />
            {m.openLiveDemo}
            <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
          </Link>
          <p className="text-center text-[0.95rem] text-balance text-on-navy-2">
            <span className="relative mr-2 inline-flex size-2.5 align-[0.05em]" aria-hidden="true">
              <span className="absolute inline-flex size-full rounded-full bg-green opacity-70 motion-safe:animate-ping" />
              <span className="relative inline-flex size-2.5 rounded-full bg-green" />
            </span>
            {m.liveDemoNote}
          </p>
        </div>
      </PageHeader>

      <section className="section shell pb-[clamp(96px,13vw,160px)]" aria-labelledby="modules-title">
        <div className="section-head" data-reveal>
          <h2 id="modules-title">{m.modulesTitle}</h2>
          <p>{m.modulesIntro}</p>
        </div>

        <div
          className="grid grid-cols-[minmax(240px,300px)_minmax(0,1fr)] rounded-panel bg-navy p-(--frame) shadow-card max-[860px]:grid-cols-1"
          data-reveal
        >
          <div
            className="flex flex-col gap-0.5 py-5 pr-3 pl-2 max-[860px]:flex-row max-[860px]:gap-1.5 max-[860px]:overflow-x-auto max-[860px]:px-1 max-[860px]:pt-1.5 max-[860px]:pb-3.5 max-[860px]:[scrollbar-width:none] max-[860px]:[&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label={m.tablist}
            aria-orientation="vertical"
            onKeyDown={onKeyDown}
          >
            <span
              className="px-3.5 pb-3.5 font-data text-[0.807rem] tracking-[0.06em] text-on-navy-2 uppercase max-[860px]:hidden"
              aria-hidden="true"
            >
              {m.dashboard}
            </span>
            {MODULES.map((m, n) => {
              const Icon = m.icon
              return (
                <button
                  key={m.slug}
                  ref={(el) => {
                    tabs.current[n] = el
                  }}
                  type="button"
                  role="tab"
                  id={`mod-tab-${m.slug}`}
                  aria-selected={n === active}
                  aria-controls="mod-panel"
                  tabIndex={n === active ? 0 : -1}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-[11px] text-left font-[550] text-on-navy-2 transition-colors duration-[180ms] ease-out hover:text-white focus-visible:outline-(--tone) focus-visible:-outline-offset-2 aria-selected:bg-navy-2 aria-selected:text-white max-[860px]:w-auto max-[860px]:flex-none max-[860px]:whitespace-nowrap [&_svg]:flex-none [&_svg]:transition-colors aria-selected:[&_svg]:text-(--tone)"
                  style={tone(n)}
                  onClick={() => setActive(n)}
                >
                  <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                  {m.name}
                </button>
              )
            })}
          </div>

          <div
            id="mod-panel"
            role="tabpanel"
            aria-labelledby={`mod-tab-${mod.slug}`}
            className="min-h-[560px] overflow-hidden rounded-[calc(var(--panel-radius)-var(--frame))] bg-white max-[860px]:min-h-0"
            style={tone(active)}
          >
            <ModulePreview key={mod.slug} mod={mod} />
          </div>
        </div>
      </section>
    </>
  )
}

function ModulePreview({ mod }: { mod: Module }) {
  const m = useMessages(platformPageMessages)
  const Icon = mod.icon
  const related = mod.related.map(moduleBySlug).filter((m): m is Module => !!m)

  return (
    <div className="flex h-full flex-col gap-[clamp(28px,4vw,44px)] bg-linear-to-b from-(--tone-wash) to-white to-46% p-[clamp(28px,4.5vw,56px)] motion-safe:animate-preview-in">
      <div className="flex items-start gap-[22px] max-[860px]:flex-col max-[860px]:gap-4">
        <span
          className="grid size-[68px] flex-none place-items-center rounded-[18px] bg-white text-(--tone-ink) shadow-[0_1px_2px_rgba(22,34,46,0.06),0_10px_24px_-12px_rgba(22,34,46,0.3)]"
          aria-hidden="true"
        >
          <Icon size={30} strokeWidth={1.6} />
        </span>
        <div>
          <h3 className="font-display text-[clamp(1.8rem,3.4vw,2.8rem)] leading-[1.05] font-[680] tracking-[-0.03em] text-balance">
            {mod.name}
          </h3>
          <p className="mt-2.5 max-w-[46ch] text-[1.29rem] text-ink-2">{mod.tagline}</p>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-[clamp(28px,4vw,56px)] max-[860px]:grid-cols-1">
        <ul>
          {mod.does.map((d) => (
            <li key={d} className="flex gap-3 border-t border-rule py-[13px]">
              <Check className="mt-1 flex-none text-(--tone-ink)" size={15} strokeWidth={2.6} aria-hidden="true" />
              {d}
            </li>
          ))}
        </ul>

        <div>
          <p className="mb-2.5 text-[0.953rem] font-[650] text-ink-3">{m.usedBy}</p>
          <ul className="flex flex-wrap gap-2">
            {mod.who.map((w) => (
              <li key={w.role} className="rounded-full bg-(--tone-wash) px-3 py-1.5 text-[1.009rem] font-semibold text-(--tone-ink)">
                {w.role}
              </li>
            ))}
          </ul>

          {related.length > 0 && (
            <>
              <p className="mt-6 mb-2.5 text-[0.953rem] font-[650] text-ink-3">{m.worksWith}</p>
              <p className="text-ink-2">
                {related.map((r, n) => (
                  <span key={r.slug}>
                    {n > 0 && ', '}
                    <Link
                      to="/platform/$slug" params={{ slug: r.slug }}
                      className="font-semibold text-ink decoration-(--tone) underline-offset-[3px]"
                    >
                      {r.name}
                    </Link>
                  </span>
                ))}
              </p>
            </>
          )}
        </div>
      </div>

      <Link className="button button--primary self-start" to="/platform/$slug" params={{ slug: mod.slug }}>
        {m.open(mod.name)}
        <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
      </Link>
    </div>
  )
}
