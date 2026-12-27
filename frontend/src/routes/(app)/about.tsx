import { Building2, Languages, Layers, Mail, MapPin, Phone, School, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ClosingCta } from '#/components/ClosingCta'
import { PageHeader } from '#/components/PageHeader'
import { useLocale, useMessages } from '#/lib/i18n'
import { SITE } from '#/lib/site'
import { useTitle } from '#/lib/use-title'
import { aboutPageMessages } from './-about.messages'

export const Route = createFileRoute('/(app)/about')({
  component: AboutPage,
})

const COMPANY_NAME = 'Shigjeta LLC'

// One icon per value, in the order the values are written
const VALUE_ICONS: LucideIcon[] = [Layers, Languages, UsersRound, School]

function AboutPage() {
  const m = useMessages(aboutPageMessages)
  const locale = useLocale()
  useTitle(m.pageTitle)
  const details = [
    { icon: Building2, label: m.company, value: COMPANY_NAME, href: null },
    { icon: MapPin, label: m.location, value: SITE.address[locale], href: null },
    { icon: Mail, label: m.email, value: SITE.email, href: `mailto:${SITE.email}` },
    { icon: Phone, label: m.phone, value: SITE.phone, href: SITE.phoneHref },
  ]

  return (
    <>
      <PageHeader
        id="about-page-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />

      <section className="section shell grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-[clamp(32px,6vw,96px)] max-[860px]:grid-cols-1" aria-labelledby="about-story">
        <h2 id="about-story" className="text-[clamp(2rem,4vw,3.2rem)] leading-[1.02] font-bold tracking-[-0.035em]" data-reveal>
          {m.storyTitle}
        </h2>
        <div className="grid gap-5 text-[clamp(1.08rem,1.4vw,1.22rem)] text-ink-2" data-reveal>
          {m.story.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section className="section shell" aria-labelledby="about-values">
        <div className="section-head" data-reveal>
          <h2 id="about-values">{m.valuesTitle}</h2>
        </div>
        <ul className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[600px]:grid-cols-1">
          {m.values.map((value, index) => {
            const Icon = VALUE_ICONS[index] ?? Layers
            return (
              <li key={value.title} className="flex flex-col gap-3 rounded-card border border-rule bg-white p-6" data-reveal>
                <span className="grid size-12 place-items-center rounded-[14px] bg-green-wash text-green-deep" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.9} />
                </span>
                <h3 className="font-display text-[1.2rem] font-[650] tracking-[-0.015em]">{value.title}</h3>
                <p className="text-ink-2">{value.text}</p>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="section shell" aria-labelledby="about-who">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[clamp(28px,5vw,72px)] rounded-panel bg-white p-[clamp(28px,4.5vw,56px)] shadow-[inset_0_0_0_1px_var(--rule)] max-[860px]:grid-cols-1" data-reveal>
          <div className="flex flex-col gap-4">
            <h2 id="about-who" className="text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.05] font-bold tracking-[-0.03em]">
              {m.whoTitle}
            </h2>
            <p className="text-[1.1rem] text-ink-2">{m.whoText}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link className="button button--primary" to="/contact">
                {m.contactUs}
              </Link>
              <Link className="button button--ghost" to="/live-demo">
                {m.liveDemo}
              </Link>
            </div>
          </div>
          <dl className="grid content-start">
            {details.map((detail) => (
              <div key={detail.label} className="flex items-center gap-4 border-t border-rule py-4 first:border-t-0 first:pt-0">
                <span className="grid size-10 flex-none place-items-center rounded-xl bg-green-wash text-green-deep" aria-hidden="true">
                  <detail.icon size={18} strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <dt className="text-[0.9rem] font-[650] text-ink-3">{detail.label}</dt>
                  <dd className="font-semibold break-words">
                    {detail.href ? (
                      <a className="text-ink no-underline hover:underline" href={detail.href}>
                        {detail.value}
                      </a>
                    ) : (
                      detail.value
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ClosingCta />
    </>
  )
}
