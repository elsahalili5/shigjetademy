import { PageHeader } from '#/components/PageHeader'
import { useMessages } from '#/lib/i18n'
import { useTitle } from '#/lib/use-title'
import { guideMessages } from './GuidePage.messages'

/** A step-by-step guide to setting up Shigjetademy, laid out like the legal pages: a contents list that stays in view, then the steps */
export function GuidePage() {
  const m = useMessages(guideMessages)
  const STEPS = m.steps
  useTitle(m.pageTitle)
  return (
    <>
      <PageHeader
        id="guide-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />
      <section className="section shell grid grid-cols-[minmax(200px,3fr)_minmax(0,7fr)] items-start gap-[clamp(32px,6vw,96px)] pb-[clamp(96px,13vw,160px)] max-[860px]:grid-cols-1">
        {/* Contents list stays in view while reading */}
        <nav className="sticky top-[calc(var(--nav-h)+24px)] max-[860px]:static" aria-label={m.contents}>
          <ol className="border-l border-rule-strong">
            {STEPS.map((step, index) => (
              <li key={step.id}>
                <a href={`#${step.id}`} className="flex gap-2.5 py-[7px] pl-4 text-ink-2 no-underline hover:text-green-deep">
                  <span className="w-5 flex-none text-ink-3 tabular-nums">{index + 1}</span>
                  {step.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <ol className="max-w-[68ch] text-[1.178rem] text-ink-2 [&_a]:font-semibold [&_a]:text-green-deep [&_strong]:text-ink [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-[1.2em] [&_:is(p,ul)+:is(p,ul)]:mt-3">
          {STEPS.map((step, index) => (
            <li
              key={step.id}
              id={step.id}
              aria-labelledby={`${step.id}-h`}
              className="scroll-mt-[calc(var(--nav-h)+24px)] pb-9 [&+li]:border-t [&+li]:border-rule [&+li]:pt-9"
            >
              <h2 id={`${step.id}-h`} className="mb-3.5 flex items-baseline gap-3 text-[clamp(1.35rem,2vw,1.65rem)] font-[650] tracking-[-0.02em] text-ink">
                <span className="grid size-9 flex-none place-items-center self-center rounded-full bg-green-wash text-[1rem] text-green-deep tabular-nums" aria-hidden="true">
                  {index + 1}
                </span>
                {step.heading}
              </h2>
              {step.body}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
