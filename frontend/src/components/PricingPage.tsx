import type { CSSProperties } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { BASIS_POINTS, PLATFORM_COMMISSION_BPS } from '@shigjetademy/shared/money'
import { formatRate } from '#/lib/fee-split'
import { useTitle } from '#/lib/use-title'
import { ClosingCta } from './ClosingCta'
import { Faq } from './Faq'
import { FeeCalculator } from './FeeCalculator'
import { PageHeader } from './PageHeader'
import { useMessages } from '#/lib/i18n'
import { pricingMessages } from './PricingPage.messages'

const RATE = formatRate(PLATFORM_COMMISSION_BPS)

const KEPT_RATE = formatRate(BASIS_POINTS - PLATFORM_COMMISSION_BPS)

const i = (n: number) => ({ '--i': n }) as CSSProperties

/** The public pricing page: one rate, what it covers, how it is charged, a calculator to try it on a real course, and the questions schools ask */
export function PricingPage() {
  const m = useMessages(pricingMessages)
  useTitle(m.pageTitle)
  return (
    <>
      <PageHeader
        id="pricing-page-title"
        title={
          <>
            {m.onePrice}
            <br />
            <em>{m.ofFees(RATE)}</em>
          </>
        }
        intro={m.intro(RATE)}
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          <Link className="button bg-green text-navy hover:bg-[#2bc49c]" to="/contact">
            {m.bookDemo}
            <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
          </Link>
          <a className="button button--light" href="#calculator">
            {m.workOut}
          </a>
        </div>
      </PageHeader>

      <FeeCalculator />

      <section className="section shell" id="included" aria-labelledby="included-title">
        <div className="section-head" data-reveal>
          <h2 id="included-title">{m.includedTitle}</h2>
          <p>{m.includedIntro}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-[clamp(24px,4vw,64px)] border-t border-rule max-[700px]:grid-cols-1">
          {m.included.map((item, n) => (
            <li key={item} className="flex items-center gap-3.5 border-b border-rule py-[18px] text-[1.08rem]" data-reveal style={i(n % 2)}>
              <span className="grid size-7 flex-none place-items-center rounded-full bg-green-wash text-green-deep" aria-hidden="true">
                <Check size={15} strokeWidth={2.4} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="section shell" id="how-it-works" aria-labelledby="terms-title">
        <div className="section-head" data-reveal>
          <h2 id="terms-title">{m.howWorks(RATE)}</h2>
          <p>{m.rulesIntro}</p>
        </div>
        <dl className="grid border-t border-rule">
          {m.terms.map(({ term, detail }) => (
            <div key={term} className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(12px,3vw,48px)] border-b border-rule py-[clamp(20px,2.6vw,30px)] max-[700px]:grid-cols-1" data-reveal>
              <dt className="font-display text-[clamp(1.25rem,2vw,1.6rem)] font-[650] tracking-[-0.02em]">{term}</dt>
              <dd className="max-w-[60ch] text-[1.08rem] text-ink-2">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Faq items={m.faqs(RATE, KEPT_RATE)} title={m.faqTitle} />

      <ClosingCta />
    </>
  )
}
