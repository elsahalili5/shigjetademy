import { useId } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { PASS_MARK_PERCENT } from '@shigjetademy/shared/grades'
import type { LecturerGroupOutcome, LecturerPerformance } from '@shigjetademy/shared/lecturers'
import { SectionCard } from '#/components/SectionCard'
import { formatCount, formatPercent } from '#/lib/format-number'
import { useFormatLessonSlot } from '#/lib/use-format-date'
import { getTermLabel } from '#/modules/performance/utils/term-label'
import { groupSessionsByGroup, toAverageTone, toMarkingTone, toShare, toShareTone } from '../utils/performance-tones'
import type { Tone } from '../utils/performance-tones'

interface LecturerPerformanceReportProps {
  performance: LecturerPerformance
  pickedTermId: string | null
  onTermPick: (termId: string) => void
  /** Whose teaching it is, for the empty states: "They have" or "You have" */
  subject: 'they' | 'you'
}

const TONE_TEXT: Record<Tone, string> = { green: 'text-green-deep', kraft: 'text-kraft-ink', coral: 'text-coral-deep', muted: 'text-ink' }

const TONE_BAR: Record<Tone, string> = { green: 'bg-green-deep', kraft: 'bg-kraft', coral: 'bg-coral-deep', muted: 'bg-ink-3' }

const pluralize = ({ count, one, many }: { count: number; one: string; many: string }) => `${formatCount(count)} ${count === 1 ? one : many}`

/** A lecturer's teaching in a term: sessions, registers, marking and tests at a glance, then their groups' outcomes and the registers still to take */
export function LecturerPerformanceReport({ performance, pickedTermId, onTermPick, subject }: LecturerPerformanceReportProps) {
  const { load, registers, marking } = performance
  const handInCount = marking.marked + marking.waiting
  const testShare = toShare({ part: marking.tests_recorded, whole: marking.tests_due })

  return (
    <div className="@container grid min-w-0 gap-5 *:min-w-0">
      <TermBar performance={performance} pickedTermId={pickedTermId} onPick={onTermPick} />

      <dl className="grid grid-cols-2 gap-3 @[760px]:grid-cols-4">
        <StatTile
          label="Sessions taught"
          value={formatCount(load.sessions_taught)}
          detail={load.substitute_sessions > 0 ? `${formatCount(load.substitute_sessions)} as a substitute` : 'None as a substitute'}
          tone="muted"
        />
        <StatTile
          label="Registers taken"
          value={registers.rate === null ? '—' : formatPercent(registers.rate)}
          detail={`${formatCount(registers.taken)} of ${pluralize({ count: registers.due, one: 'session', many: 'sessions' })}`}
          tone={toShareTone(registers.rate)}
          share={registers.rate}
        />
        <StatTile
          label="Days to mark"
          value={marking.average_days_to_mark === null ? '—' : `${marking.average_days_to_mark} ${marking.average_days_to_mark === 1 ? 'day' : 'days'}`}
          detail={handInCount === 0 ? 'No hand-ins yet' : `${formatCount(marking.marked)} marked, ${formatCount(marking.waiting)} waiting`}
          tone={toMarkingTone(marking.average_days_to_mark)}
          share={toShare({ part: marking.marked, whole: handInCount })}
        />
        <StatTile
          label="Tests with results"
          value={marking.tests_due === 0 ? '—' : `${formatCount(marking.tests_recorded)} of ${formatCount(marking.tests_due)}`}
          detail={marking.tests_due === 0 ? 'No tests held yet' : 'Held so far'}
          tone={toShareTone(testShare)}
          share={testShare}
        />
      </dl>

      <SectionCard title={subject === 'you' ? 'How your groups are doing' : 'How their groups are doing'}>
        <p className="border-b border-rule px-5 py-3 text-[0.93rem] text-ink-2">
          {pluralize({ count: load.group_count, one: 'group', many: 'groups' })} and {pluralize({ count: load.student_count, one: 'student', many: 'students' })}.
          Averages and the {formatPercent(PASS_MARK_PERCENT)} pass mark come from the gradebook; attendance counts the sessions {subject === 'you' ? 'you' : 'they'} taught.
        </p>
        <GroupOutcomes groups={performance.groups} subject={subject} />
      </SectionCard>

      {registers.missing_count > 0 ? <MissingRegisters performance={performance} /> : null}
    </div>
  )
}

interface TermBarProps {
  performance: LecturerPerformance
  pickedTermId: string | null
  onPick: (termId: string) => void
}

/** Which term the numbers cover, counted up to today, and the picker to change it; without terms, every date counts */
function TermBar({ performance, pickedTermId, onPick }: TermBarProps) {
  const selectId = useId()
  if (!performance.term) return <p className="text-ink-2">No terms are set up, so this covers each group’s whole year so far.</p>
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[0.95rem] text-ink-2">
        Counted up to today in <span className="font-semibold text-ink">{getTermLabel(performance.term)}</span>
      </p>
      <div className="flex items-center gap-2.5">
        <label htmlFor={selectId} className="text-[0.93rem] font-semibold text-ink-2">
          Term
        </label>
        <span className="relative">
          <select
            id={selectId}
            className="min-h-10 appearance-none rounded-full border border-rule-strong bg-white pr-9 pl-4 text-[0.95rem] font-semibold transition-[border-color,box-shadow] duration-150 hover:border-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none"
            value={pickedTermId ?? performance.term.id}
            onChange={(event) => onPick(event.target.value)}
          >
            {performance.terms.map((term) => (
              <option key={term.id} value={term.id}>
                {getTermLabel(term)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-3" size={16} strokeWidth={2} aria-hidden="true" />
        </span>
      </div>
    </div>
  )
}

interface StatTileProps {
  label: string
  value: string
  detail: string
  tone: Tone
  /** The share the bar under the value fills, 0 to 100; no bar without one */
  share?: number | null
}

function StatTile({ label, value, detail, tone, share }: StatTileProps) {
  return (
    <div className="grid min-w-0 content-start gap-1 rounded-card border border-rule bg-white px-4 py-3.5">
      <dt className="text-[0.93rem] text-ink-2">{label}</dt>
      <dd className="grid gap-1.5">
        <span className={`text-[1.75rem] leading-tight font-semibold tabular-nums ${TONE_TEXT[tone]}`}>{value}</span>
        {share === undefined ? null : <ShareBar share={share} tone={tone} />}
        <span className="text-[0.88rem] text-ink-3">{detail}</span>
      </dd>
    </div>
  )
}

interface ShareBarProps {
  share: number | null
  tone: Tone
  className?: string
}

/** A thin bar filled to the share; empty with nothing to measure */
function ShareBar({ share, tone, className = '' }: ShareBarProps) {
  return (
    <span className={`block h-1.5 overflow-hidden rounded-full bg-mist ${className}`} aria-hidden="true">
      <span className={`block h-full rounded-full ${TONE_BAR[tone]}`} style={{ width: `${Math.min(100, Math.max(0, share ?? 0))}%` }} />
    </span>
  )
}

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[0.87rem] font-[650] text-ink-3'

const CELL_CLASS = 'px-4 py-3 tabular-nums'

interface GroupOutcomesProps {
  groups: LecturerGroupOutcome[]
  subject: 'they' | 'you'
}

function GroupOutcomes({ groups, subject }: GroupOutcomesProps) {
  if (groups.length === 0) {
    return <p className="px-5 py-4 text-ink-2">{subject === 'you' ? 'You have' : 'They have'} no groups of their own this term. Sessions covered as a substitute still count above.</p>
  }
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label="Group outcomes">
        <thead className="border-b border-rule">
          <tr>
            <th scope="col" className={HEADER_CELL_CLASS}>
              Group
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              Students
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              Sessions
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              Average
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              Below {formatPercent(PASS_MARK_PERCENT)}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              Attendance
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map((outcome) => (
            <GroupOutcomeRow key={outcome.group.id} outcome={outcome} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface GroupOutcomeRowProps {
  outcome: LecturerGroupOutcome
}

function GroupOutcomeRow({ outcome }: GroupOutcomeRowProps) {
  const average = outcome.average?.percent ?? null
  const averageTone = toAverageTone(average)
  return (
    <tr className="border-b border-rule last:border-b-0">
      <th scope="row" className="px-4 py-3 text-left font-normal">
        <span className="grid leading-tight">
          <span className="font-semibold whitespace-nowrap">{outcome.group.name}</span>
          <span className="text-[0.88rem] text-ink-3">{outcome.group.course_name}</span>
        </span>
      </th>
      <td className={CELL_CLASS}>{formatCount(outcome.student_count)}</td>
      <td className={CELL_CLASS}>{formatCount(outcome.sessions_taught)}</td>
      <td className={CELL_CLASS}>
        <MeterCell value={average === null ? '—' : formatPercent(average)} share={average} tone={averageTone} />
      </td>
      <td className={`${CELL_CLASS} ${outcome.below_pass_count > 0 ? 'font-semibold text-coral-deep' : ''}`}>{formatCount(outcome.below_pass_count)}</td>
      <td className={CELL_CLASS}>
        <MeterCell value={outcome.attendance.rate === null ? '—' : formatPercent(outcome.attendance.rate)} share={outcome.attendance.rate} tone={toShareTone(outcome.attendance.rate)} />
      </td>
    </tr>
  )
}

interface MeterCellProps {
  value: string
  share: number | null
  tone: Tone
}

/** A percentage with a short bar under it */
function MeterCell({ value, share, tone }: MeterCellProps) {
  return (
    <span className="grid w-20 gap-1">
      <span className={`font-semibold ${share === null ? 'text-ink-3' : TONE_TEXT[tone]}`}>{value}</span>
      {share === null ? null : <ShareBar share={share} tone={tone} />}
    </span>
  )
}

interface MissingRegistersProps {
  performance: LecturerPerformance
}

/** The latest sessions taught without a register, newest first, gathered by group as dated chips */
function MissingRegisters({ performance }: MissingRegistersProps) {
  const formatSlot = useFormatLessonSlot()
  const { missing, missing_count: missingCount } = performance.registers
  const more = missingCount - missing.length
  const byGroup = groupSessionsByGroup(missing)

  return (
    <SectionCard
      title={`Registers still to take (${formatCount(missingCount)})`}
      action={
        <Link to="/dashboard/attendance" className="group/take inline-flex items-center gap-1.5 text-[0.95rem] font-[650] text-green-deep no-underline">
          Open attendance
          <ArrowRight className="transition-transform duration-200 ease-out group-hover/take:translate-x-0.5" size={15} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      }
    >
      <ul>
        {byGroup.map((sessions) => {
          const group = sessions[0]?.group
          if (!group) return null
          return (
            <li key={group.id} className="grid gap-2.5 border-b border-rule px-5 py-4 last:border-b-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">{group.name}</span>
                <span className="text-[0.9rem] text-ink-3">
                  {group.course_name} · {pluralize({ count: sessions.length, one: 'session', many: 'sessions' })}
                </span>
              </p>
              <ul className="flex flex-wrap gap-2">
                {sessions.map((session) => (
                  <li key={`${session.date}-${session.start_time}`} className="rounded-full border border-coral-deep/25 bg-coral-wash px-3 py-1 text-[0.88rem] font-semibold text-coral-deep tabular-nums">
                    <time dateTime={`${session.date}T${session.start_time}`}>{formatSlot({ day: session.date, time: session.start_time })}</time>
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ul>
      {more > 0 ? <p className="border-t border-rule px-5 py-3 text-[0.93rem] text-ink-3">And {pluralize({ count: more, one: 'earlier session', many: 'earlier sessions' })}.</p> : null}
    </SectionCard>
  )
}
