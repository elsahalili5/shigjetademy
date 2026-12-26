import { useId, useState } from 'react'
import { BASIS_POINTS, PLATFORM_COMMISSION_BPS, toMinorUnits } from '@shigjetademy/shared/money'
import { formatRate, getFeeSplit } from '#/lib/fee-split'
import { formatMoney } from '#/lib/payment-terms'
import { useMessages } from '#/lib/i18n'
import { feeCalculatorMessages } from './FeeCalculator.messages'

const CURRENCY = 'EUR'

const CADENCES = ['MONTHLY', 'YEARLY', 'ONE_TIME'] as const

type Cadence = (typeof CADENCES)[number]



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
  const m = useMessages(feeCalculatorMessages)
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
        <h2 id="calculator-title">{m.title}</h2>
        <p>{m.intro}</p>
      </div>

      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(14px,2vw,24px)] max-[900px]:grid-cols-1" data-reveal>
        <form className="grid content-start gap-7 rounded-(--radius) bg-mist p-[clamp(24px,3vw,40px)]" onSubmit={(event) => event.preventDefault()} aria-label={m.course}>
          <div className="grid gap-2">
            <label htmlFor={feeId} className="font-semibold">
              {m.fee}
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
              {feeMinor === null ? m.feeError : m.feeHint}
            </p>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 font-semibold">{m.howOften}</legend>
            <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-mist-deep p-1">
              {CADENCES.map((option) => (
                <label
                  key={option}
                  className="grid min-h-11 cursor-pointer place-items-center rounded-[10px] px-2 text-center text-[0.98rem] font-semibold text-ink-2 transition-[background-color,color,box-shadow] duration-150 ease-out has-checked:bg-white has-checked:text-ink has-checked:shadow-[0_1px_2px_rgba(22,34,46,0.08),0_6px_14px_-8px_rgba(22,34,46,0.3)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-deep"
                >
                  <input type="radio" name="cadence" value={option} checked={cadence === option} onChange={() => setCadence(option)} className="sr-only" />
                  {m.cadences[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-2">
            <label htmlFor={studentsId} className="font-semibold">
              {m.students}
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
              {students === null ? m.studentsError : m.studentsHint}
            </p>
          </div>
        </form>

        <div
          className="relative isolate grid content-between gap-8 overflow-hidden rounded-(--radius) bg-navy bg-[radial-gradient(70%_80%_at_100%_0%,rgba(31,176,139,0.18),transparent_70%)] p-[clamp(24px,3.4vw,48px)] text-on-navy"
          role="status"
          aria-live="polite"
          aria-label={m.split}
        >
          <div>
            <p className="text-[1.05rem] text-on-navy-2">{m.keeps}</p>
            <p className="mt-1 font-display text-[clamp(2.6rem,5.6vw,4.6rem)] leading-none font-bold tracking-[-0.035em] text-white tabular">{split ? money(split.keptMinor) : '–'}</p>
            <p className="mt-2 text-on-navy-2">{m.periods[cadence]}</p>
          </div>

          <div className="grid gap-3">
            <div className="flex justify-between text-[0.93rem] text-on-navy-2">
              <span>{m.toSchool(KEPT_RATE)}</span>
              <span className="text-kraft">{m.commission(RATE)}</span>
            </div>
            <SplitBar isEmpty={!split || split.collectedMinor === 0} />
          </div>

          <dl className="grid gap-0 border-t border-white/12 text-[1.05rem]">
            <SplitRow term={m.familiesPay} value={split ? money(split.collectedMinor) : '–'} />
            <SplitRow term={m.platformCommission(RATE)} value={split ? money(split.commissionMinor) : '–'} tone="kraft" />
            <SplitRow term={m.keeps} value={split ? money(split.keptMinor) : '–'} isStrong />
          </dl>

          <p className="text-[0.9rem] text-on-navy-2">{m.example}</p>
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
