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

const RATE = formatRate(PLATFORM_COMMISSION_BPS)

const KEPT_RATE = formatRate(BASIS_POINTS - PLATFORM_COMMISSION_BPS)

const i = (n: number) => ({ '--i': n }) as CSSProperties

const INCLUDED = [
  'Students, parents and enrolment',
  'Courses, groups and timetables',
  'Attendance registers and lesson plans',
  'Assignments, online tests and the gradebook',
  'Learning materials and student documents',
  'Invoices, online payments and receipts',
  'Announcements, discussions and messages',
  'Performance for students, groups and lecturers',
  'Dashboards for owners, admins, lecturers, students and parents',
  'No charge per student, staff member or group',
]

const TERMS = [
  { term: 'Only on fees that are paid', detail: 'The commission is owed when an invoice is paid. An unpaid or cancelled invoice costs you nothing.' },
  { term: 'Refunds give it back', detail: 'Refund a payment, in full or in part, and the commission on it comes back in the same proportion.' },
  { term: 'Online or offline, the same rate', detail: `${RATE} of the course fee, whether families pay online through Shigjetademy or your school records a cash or bank payment.` },
  { term: 'No fee, no commission', detail: 'The commission applies to course fees students pay. A course with no fee carries no commission.' },
  { term: 'Every cent in view', detail: 'Your Payments page shows what families paid, the platform commission and what you are owed, payment by payment.' },
]

const PRICING_FAQS = [
  { q: 'Is there a subscription or a setup fee?', a: `No. The ${RATE} platform commission on course fees is the whole price. There are no plans to choose between and nothing to pay before your first fee comes in.` },
  { q: 'Who pays the commission, the school or the families?', a: `It comes out of the course fee. Families pay the fee you set, and your school keeps ${KEPT_RATE} of it.` },
  { q: 'What about public schools or courses with no fee?', a: 'The commission applies only to course fees students pay. A course with no fee carries no commission.' },
  { q: 'Do we pay more as we grow?', a: `The rate stays ${RATE}. More students paying fees means more commission, but there is never a charge per user, per class or per branch.` },
  { q: `Is the ${RATE} a card processing fee?`, a: 'No. It is Shigjetademy’s platform commission on course fees, the price of using the platform, and it is the same however a fee is paid.' },
  { q: 'How do we get started?', a: 'Book a demo. We will walk you through the platform with your own courses and fees, and set up your organization with you.' },
]

/** The public pricing page: one rate, what it covers, how it is charged, a calculator to try it on a real course, and the questions schools ask */
export function PricingPage() {
  useTitle('Pricing · Shigjetademy')
  return (
    <>
      <PageHeader
        id="pricing-page-title"
        title={
          <>
            One price.
            <br />
            <em>{RATE} of course fees.</em>
          </>
        }
        intro={`No plans, no subscriptions and no charge per user. Shigjetademy takes a ${RATE} platform commission on the course fees your students pay, and that is the whole price.`}
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          <Link className="button bg-green text-navy hover:bg-[#2bc49c]" to="/contact">
            Book a demo
            <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
          </Link>
          <a className="button button--light" href="#calculator">
            Work out your fees
          </a>
        </div>
      </PageHeader>

      <FeeCalculator />

      <section className="section shell" id="included" aria-labelledby="included-title">
        <div className="section-head" data-reveal>
          <h2 id="included-title">Everything is included.</h2>
          <p>Every feature and every role from the first day. Nothing waits behind a bigger plan, because there are no plans.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-[clamp(24px,4vw,64px)] border-t border-rule max-[700px]:grid-cols-1">
          {INCLUDED.map((item, n) => (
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
          <h2 id="terms-title">How the {RATE} works.</h2>
          <p>A few plain rules, the same for a single teacher and for an academy with several branches.</p>
        </div>
        <dl className="grid border-t border-rule">
          {TERMS.map(({ term, detail }) => (
            <div key={term} className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(12px,3vw,48px)] border-b border-rule py-[clamp(20px,2.6vw,30px)] max-[700px]:grid-cols-1" data-reveal>
              <dt className="font-display text-[clamp(1.25rem,2vw,1.6rem)] font-[650] tracking-[-0.02em]">{term}</dt>
              <dd className="max-w-[60ch] text-[1.08rem] text-ink-2">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Faq items={PRICING_FAQS} title="Pricing questions." />

      <ClosingCta />
    </>
  )
}
