import { PageHeader } from '#/components/PageHeader'
import { Link } from '@tanstack/react-router'
import { useMessages } from '#/lib/i18n'
import { useTitle } from '#/lib/use-title'
import { legalMessages } from './LegalPage.messages'

type Kind = 'privacy' | 'terms' | 'security'

export function LegalPage({ kind }: { kind: Kind }) {
  const m = useMessages(legalMessages)
  const DOCS = m.docs
  const doc = DOCS[kind]
  useTitle(`${doc.title} · Shigjetademy`)
  return (
    <>
      <PageHeader id={`${kind}-title`} title={doc.title} intro={doc.intro} />
      <section className="section shell grid grid-cols-[minmax(200px,3fr)_minmax(0,7fr)] items-start gap-[clamp(32px,6vw,96px)] pb-[clamp(96px,13vw,160px)] max-[860px]:grid-cols-1">
        {/* Contents list stays in view while reading */}
        <nav className="sticky top-[calc(var(--nav-h)+24px)] max-[860px]:static" aria-label={m.contents}>
          <p className="mb-4 font-data text-[0.897rem] text-ink-3">{m.lastUpdated(doc.updated)}</p>
          <ol className="border-l border-rule-strong">
            {doc.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block py-[7px] pl-4 text-ink-2 no-underline hover:text-green-deep">
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-[68ch] text-[1.178rem] text-ink-2 [&_a]:font-semibold [&_a]:text-green-deep [&_strong]:text-ink [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-[1.2em] [&_:is(p,ul)+:is(p,ul)]:mt-3">
          {doc.sections.map((s) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-h`}
              className="scroll-mt-[calc(var(--nav-h)+24px)] pb-9 [&+section]:border-t [&+section]:border-rule [&+section]:pt-9"
            >
              <h2 id={`${s.id}-h`} className="mb-3.5 text-[clamp(1.35rem,2vw,1.65rem)] font-[650] tracking-[-0.02em] text-ink">{s.heading}</h2>
              {s.body}
            </section>
          ))}

          <p className="border-t border-rule-strong pt-7">
            {m.alsoSee}{' '}
            {(['privacy', 'terms', 'security'] as Kind[])
              .filter((k) => k !== kind)
              .map((k, n) => (
                <span key={k}>
                  {n > 0 && m.and}
                  <Link to={`/${k}`}>{DOCS[k].title}</Link>
                </span>
              ))}
            .
          </p>
        </div>
      </section>
    </>
  )
}
