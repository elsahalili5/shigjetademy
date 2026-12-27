import { Mail, MapPin, Phone } from 'lucide-react'
import wordmark from '#/assets/brand/shigjetademy-wordmark.png'
import { Link } from '@tanstack/react-router'
import { SITE } from '#/lib/site'
import { SocialLinks } from './SocialLinks'
import { useLocale, useMessages } from '#/lib/i18n'
import { footerMessages } from './Footer.messages'

const YEAR = new Date().getFullYear()

export function Footer() {
  const m = useMessages(footerMessages)
  const locale = useLocale()
  const contact = [
    SITE.email && { icon: Mail, label: SITE.email, href: `mailto:${SITE.email}` },
    SITE.phone && { icon: Phone, label: SITE.phone, href: SITE.phoneHref },
    { icon: MapPin, label: SITE.address[locale], href: null },
  ].filter(Boolean) as { icon: typeof Mail; label: string; href: string | null }[]

  return (
    <footer className="mx-(--frame) px-(--gutter) pt-16 pb-9">
      <div className="grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_minmax(0,1.4fr)] gap-x-[clamp(24px,3.4vw,56px)] gap-y-10 max-[1100px]:grid-cols-4 max-[640px]:grid-cols-2">
        <div className="max-[1100px]:col-span-full">
          <img className="block h-11 w-auto" src={wordmark} alt="Shigjetademy" width={192} height={48} />
          <p className="mt-4 max-w-[32ch] text-[1.032rem] text-ink-2">{m.tagline}</p>

        </div>

        {m.columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="text-[0.897rem] font-bold text-ink">{col.title}</p>
            <ul className="mt-3.5 grid gap-2.5">
              {col.links.map((l) => (
                <li key={`${l.href}-${l.label}`}>
                  <Link
                    to={l.href}
                    activeOptions={{ exact: true }}
                    className="text-[1.032rem] text-ink-2 no-underline transition-colors duration-150 hover:text-ink hover:underline aria-[current=page]:text-green-deep"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="max-[640px]:col-span-full">
          <p className="text-[0.897rem] font-bold text-ink">{m.talkToUs}</p>
          <ul className="mt-3.5 grid gap-2.5">
            {contact.map(({ icon: Icon, label, href }) => (
              <li key={label} className="flex items-start gap-2.5 text-[1.032rem] text-ink-2">
                <Icon className="mt-[0.3em] flex-none text-green-deep" size={16} strokeWidth={1.9} aria-hidden="true" />
                {href ? (
                  <a className="break-all text-ink-2 no-underline transition-colors duration-150 hover:text-ink hover:underline" href={href}>
                    {label}
                  </a>
                ) : (
                  <span>{label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
        <p className="text-[0.919rem] text-ink-3">{m.rights(YEAR)}</p>
        <SocialLinks />
      </div>
    </footer>
  )
}
