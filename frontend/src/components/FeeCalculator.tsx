import { useId, useState } from 'react'
import { BASIS_POINTS, PLATFORM_COMMISSION_BPS, toMinorUnits } from '@shigjetademy/shared/money'
import { formatRate, getFeeSplit } from '#/lib/fee-split'
import { formatMoney } from '#/lib/payment-terms'

const CURRENCY = 'EUR'

const CADENCES = ['MONTHLY', 'YEARLY', 'ONE_TIME'] as const

type Cadence = (typeof CADENCES)[number]

const CADENCE_LABELS = { MONTHLY: 'Monthly', YEARLY: 'Yearly', ONE_TIME: 'Once' } as const satisfies Record<Cadence, string>

const PERIOD_LABELS = { MONTHLY: 'every month', YEARLY: 'every year', ONE_TIME: 'for the course' } as const satisfies Record<Cadence, string>

const MAX_STUDENTS = 100_000

const RATE = formatRate(PLATFORM_COMMISSION_BPS)

const KEPT_RATE = formatRate(BASIS_POINTS - PLATFORM_COMMISSION_BPS)

const parseStudents = (text: string) => {
  const count = Number(text)
  return Number.isInteger(count) && count >= 1 && count <= MAX_STUDENTS ? count : null
}

const INPUT_CLASS =
  'min-h-[54px] w-full rounded-[12px] border border-rule-strong bg-white px-4 text-[1.15rem] tabular text-ink transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none aria-invalid:border-coral-deep'

/** One course's fee and students in, what families pay, the platform commission and what the school keeps out: the same split the Payments page records */
export function FeeCalculator() {
  const [feeText, setFeeText] = useState('45')
  const [cadence, setCadence] = useState<Cadence>('MONTHLY')
  const [studentsText, setStudentsText] = useState('24')
  const feeId = useId()
  const studentsId = useId()
  const feeHintId = useId()
  const studentsHintId = useId()

  const feeMinor = toMinorUnits(feeText)
  const students = parseStudents(studentsText)
  const split = feeMinor !== null && students !== null ? getFeeSplit({ feeMinor, students, feeRateBps: PLATFORM_COMMISSION_BPS }) : null
  const money = (minor: number) => formatMoney({ minor, currency: CURRENCY })

  return (
    <section className="section shell" id="calculator" aria-labelledby="calculator-title">
      <div className="section-head" data-reveal>
        <h2 id="calculator-title">Work it out with your own numbers.</h2>
        <p>Type in one of your courses. The split is rounded one student payment at a time, exactly as your Payments page records it.</p>
      </div>

      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(14px,2vw,24px)] max-[900px]:grid-cols-1" data-reveal>
        <form className="grid content-start gap-7 rounded-(--radius) bg-mist p-[clamp(24px,3vw,40px)]" onSubmit={(event) => event.preventDefault()} aria-label="Your course">
          <div className="grid gap-2">
            <label htmlFor={feeId} className="font-semibold">
              Course fee per student
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[1.15rem] text-ink-2" aria-hidden="true">
                €
              </span>
              <input
                id={feeId}
                className={`${INPUT_CLASS} pl-9`}
                inputMode="decimal"
                autoComplete="off"
                value={feeText}
                onChange={(event) => setFeeText(event.target.value)}
                aria-invalid={feeMinor === null}
                aria-describedby={feeHintId}
              />
            </div>
            <p id={feeHintId} className={`text-[0.93rem] ${feeMinor === null ? 'text-coral-deep' : 'text-ink-2'}`}>
              {feeMinor === null ? 'Enter an amount like 45 or 45.50.' : 'In euros, what one student pays each time.'}
            </p>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 font-semibold">How often families pay</legend>
            <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-mist-deep p-1">
              {CADENCES.map((option) => (
                <label
                  key={option}
                  className="grid min-h-11 cursor-pointer place-items-center rounded-[10px] px-2 text-center text-[0.98rem] font-semibold text-ink-2 transition-[background-color,color,box-shadow] duration-150 ease-out has-checked:bg-white has-checked:text-ink has-checked:shadow-[0_1px_2px_rgba(22,34,46,0.08),0_6px_14px_-8px_rgba(22,34,46,0.3)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-deep"
                >
                  <input type="radio" name="cadence" value={option} checked={cadence === option} onChange={() => setCadence(option)} className="sr-only" />
                  {CADENCE_LABELS[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-2">
            <label htmlFor={studentsId} className="font-semibold">
              Students on the course
            </label>
            <input
              id={studentsId}
              className={INPUT_CLASS}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_STUDENTS}
              step={1}
              value={studentsText}
              onChange={(event) => setStudentsText(event.target.value)}
              aria-invalid={students === null}
              aria-describedby={studentsHintId}
            />
            <p id={studentsHintId} className={`text-[0.93rem] ${students === null ? 'text-coral-deep' : 'text-ink-2'}`}>
              {students === null ? 'Enter a whole number of students, at least 1.' : 'Everyone who pays this fee.'}
            </p>
          </div>
        </form>

        <div
          className="relative isolate grid content-between gap-8 overflow-hidden rounded-(--radius) bg-navy bg-[radial-gradient(70%_80%_at_100%_0%,rgba(31,176,139,0.18),transparent_70%)] p-[clamp(24px,3.4vw,48px)] text-on-navy"
          role="status"
          aria-live="polite"
          aria-label="Your split"
        >
          <div>
            <p className="text-[1.05rem] text-on-navy-2">Your school keeps</p>
            <p className="mt-1 font-display text-[clamp(2.6rem,5.6vw,4.6rem)] leading-none font-bold tracking-[-0.035em] text-white tabular">{split ? money(split.keptMinor) : '–'}</p>
            <p className="mt-2 text-on-navy-2">{PERIOD_LABELS[cadence]}</p>
          </div>

          <div className="grid gap-3">
            <div className="flex justify-between text-[0.93rem] text-on-navy-2">
              <span>{KEPT_RATE} to your school</span>
              <span className="text-kraft">{RATE} commission</span>
            </div>
            <SplitBar isEmpty={!split || split.collectedMinor === 0} />
          </div>

          <dl className="grid gap-0 border-t border-white/12 text-[1.05rem]">
            <SplitRow term="Families pay" value={split ? money(split.collectedMinor) : '–'} />
            <SplitRow term={`Platform commission (${RATE})`} value={split ? money(split.commissionMinor) : '–'} tone="kraft" />
            <SplitRow term="Your school keeps" value={split ? money(split.keptMinor) : '–'} isStrong />
          </dl>

          <p className="text-[0.9rem] text-on-navy-2">An example from the numbers you typed. Your own fees and students set the real amounts.</p>
        </div>
      </div>
    </section>
  )
}

interface SplitBarProps {
  isEmpty: boolean
}

/** The fee as one bar: the school's share in green, the commission as the thin kraft slice at its end */
function SplitBar({ isEmpty }: SplitBarProps) {
  return (
    <div className="flex h-4 overflow-hidden rounded-full bg-navy-2" aria-hidden="true">
      <span
        className="h-full bg-green transition-[flex-grow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ flexGrow: isEmpty ? 0 : 1 }}
      />
      <span className="h-full flex-none bg-kraft transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: isEmpty ? '0%' : RATE }} />
    </div>
  )
}

interface SplitRowProps {
  term: string
  value: string
  tone?: 'kraft'
  isStrong?: boolean
}

function SplitRow({ term, value, tone, isStrong = false }: SplitRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/12 py-3.5">
      <dt className={tone === 'kraft' ? 'text-kraft' : 'text-on-navy-2'}>{term}</dt>
      <dd className={`tabular ${isStrong ? 'font-semibold text-white' : tone === 'kraft' ? 'text-kraft' : 'text-on-navy'}`}>{value}</dd>
    </div>
  )
}
