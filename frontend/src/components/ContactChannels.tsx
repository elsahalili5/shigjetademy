import { Mail, MapPin, Phone } from 'lucide-react'
import { SITE } from '#/lib/site'
import { SocialLinks } from './SocialLinks'
import { useLocale, useMessages } from '#/lib/i18n'
import { contactChannelsMessages } from './ContactChannels.messages'

const card =
  'flex items-center gap-[18px] rounded-[20px] bg-white p-[clamp(22px,2.6vw,30px)] shadow-[inset_0_0_0_1px_var(--rule)]'
const value =
  'mt-1 inline-block font-display text-[clamp(1.15rem,1.8vw,1.4rem)] font-[650] tracking-[-0.02em] no-underline'

/** Ways to reach Shigjetademy besides the form: email, phone and social profiles, from lib/site.ts. */
export function ContactChannels() {
  const m = useMessages(contactChannelsMessages)
  const locale = useLocale()
  return (
    // The form follows closely, so the cards read as part of the same contact page
    <section
      className="shell mt-[clamp(40px,6vw,72px)] grid grid-cols-2 gap-4 max-[700px]:grid-cols-1 [&+section]:mt-[clamp(40px,6vw,72px)]"
      aria-label={m.other}
    >
      <div className={card}>
        <span
          className="grid size-12 flex-none place-items-center rounded-[14px] bg-green-wash text-green-deep"
          aria-hidden="true"
        >
          <Mail size={20} strokeWidth={1.9} />
        </span>
        <div>
          <p className="text-[0.919rem] font-[650] text-ink-3">{m.email}</p>
          {SITE.email ? (
            <a className={`${value} text-ink hover:underline`} href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
          ) : (
            <p className={`${value} text-ink-3`}>{m.soon}</p>
          )}
          <p className="mt-1 text-[0.965rem] text-ink-3">{m.questions}</p>
        </div>
      </div>

      <div className={card}>
        <span
          className="grid size-12 flex-none place-items-center rounded-[14px] bg-green-wash text-green-deep"
          aria-hidden="true"
        >
          <Phone size={20} strokeWidth={1.9} />
        </span>
        <div>
          <p className="text-[0.919rem] font-[650] text-ink-3">{m.call}</p>
          <a className={`${value} whitespace-nowrap text-ink hover:underline`} href={SITE.phoneHref}>
            {SITE.phone}
          </a>
          <p className="mt-1 flex items-center gap-1.5 text-[0.965rem] text-ink-3">
            <MapPin size={15} strokeWidth={1.9} aria-hidden="true" />
            {SITE.address[locale]}
          </p>
        </div>
      </div>

      <div className={`${card} col-span-2 max-[700px]:col-span-1 max-[900px]:flex-col max-[900px]:items-start`}>
        <div>
          <p className="text-[0.919rem] font-[650] text-ink-3">{m.follow}</p>
          <p className="mt-1 text-[0.965rem] text-ink-3">{m.news}</p>
        </div>
        <SocialLinks size="lg" className="ml-auto flex-none flex-nowrap max-[900px]:ml-0" />
      </div>
    </section>
  )
}
