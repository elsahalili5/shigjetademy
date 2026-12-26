import { PASS_MARK_PERCENT } from '@shigjetademy/shared/grades'
import type { GradeAverage, ReportCard as ReportCardData, ReportCardGroup } from '@shigjetademy/shared/grades'
import type { StudentAttendanceSummary } from '@shigjetademy/shared/student-roster'
import { formatPercent } from '#/lib/format-number'
import { useFormatDay } from '#/lib/use-format-date'
import { getTermLabel } from '../utils/term-label'
import { useMessages } from '#/lib/i18n'
import { reportCardMessages } from './report-card.messages'


interface ReportCardProps {
  card: ReportCardData
}

/** A student's term report as one A4 page: the school's letterhead, the student, a row per group and signature lines. It prints as it looks. */
export function ReportCard({ card }: ReportCardProps) {
  const m = useMessages(reportCardMessages)
  const formatDay = useFormatDay()
  const contact = [card.organization.address, card.organization.phone, card.organization.email].filter(Boolean).join(' · ')
  const period = card.term ? getTermLabel(card.term) : m.everyDate
  const details = [
    { term: m.student, value: `${card.student.first_name} ${card.student.last_name}` },
    { term: m.studentNumber, value: card.student.student_number },
    { term: m.dateOfBirth, value: card.student.date_of_birth ? formatDay(card.student.date_of_birth) : '–' },
  ]

  return (
    <article
      className="mx-auto grid w-full max-w-[210mm] gap-7 rounded-card border border-rule bg-white p-[clamp(20px,4.5vw,52px)] text-ink [print-color-adjust:exact] print:max-w-none print:rounded-none print:border-0 print:p-0"
      aria-label={m.reportCardFor({ first: card.student.first_name, last: card.student.last_name })}
    >
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-8 gap-y-4 border-b-2 border-navy pb-5 max-[560px]:grid-cols-1">
        <div className="grid min-w-0 gap-1">
          <p className="font-display text-[1.55rem] leading-tight font-[680] tracking-[-0.02em]">{card.organization.name}</p>
          {contact ? <p className="text-[0.9rem] text-ink-2">{contact}</p> : null}
        </div>
        <div className="grid justify-items-end gap-1 text-right max-[560px]:justify-items-start max-[560px]:text-left">
          <h1 className="font-display text-[1.9rem] leading-none font-[680] tracking-[-0.03em]">{m.reportCard}</h1>
          <p className="text-ink-2">{period}</p>
        </div>
      </header>

      <dl className="grid grid-cols-3 gap-x-6 gap-y-3 max-[560px]:grid-cols-1">
        {details.map((detail) => (
          <div key={detail.term} className="grid min-w-0 gap-0.5">
            <dt className="text-[0.85rem] text-ink-3">{detail.term}</dt>
            <dd className="font-semibold break-words">{detail.value}</dd>
          </div>
        ))}
      </dl>

      {card.groups.length === 0 ? (
        <p className="rounded-card border border-rule px-5 py-4 text-ink-2">{m.theStudentIsnT}</p>
      ) : (
        <ReportCardTable card={card} />
      )}

      <p className="text-[0.85rem] text-ink-3">
        {m.note(formatPercent(PASS_MARK_PERCENT))}
      </p>

      <div className="grid grid-cols-3 gap-8 pt-6 max-[640px]:grid-cols-1 max-[640px]:gap-10">
        {m.signatures.map((label) => (
          <div key={label} className="grid gap-1.5 border-t border-ink-3 pt-2">
            <span className="text-[0.85rem] text-ink-2">{label}</span>
          </div>
        ))}
      </div>

      <footer className="flex flex-wrap justify-between gap-2 border-t border-rule pt-3 text-[0.8rem] text-ink-3">
        <span>{m.issuedOn(formatDay(card.issued_on))}</span>
        <span>{m.fromTheSchoolS}</span>
      </footer>
    </article>
  )
}

interface ReportCardTableProps {
  card: ReportCardData
}

function ReportCardTable({ card }: ReportCardTableProps) {
  const m = useMessages(reportCardMessages)
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full min-w-[560px] border-collapse text-left text-[0.95rem] print:min-w-0">
        <caption className="sr-only">{m.resultsAndAttendanceBy}</caption>
        <thead>
          <tr className="border-b border-rule-strong text-[0.82rem] text-ink-3">
            <th scope="col" className="py-2 pr-3 font-semibold">
              {m.courseAndGroup}
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold">
              {m.lecturer}
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">
              {m.average}
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">
              {m.work}
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              {m.attendance}
            </th>
          </tr>
        </thead>
        <tbody>
          {card.groups.map((row) => (
            <ReportCardRow key={row.group.id} row={row} />
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-navy">
            <th scope="row" colSpan={2} className="py-3 pr-3 font-semibold">
              {m.overall}
            </th>
            <td className="py-3 pr-3 text-right">
              <AverageCell average={card.average} />
            </td>
            <td className="py-3 pr-3" />
            <td className="py-3 text-right">
              <AttendanceCell attendance={card.attendance} />
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

interface ReportCardRowProps {
  row: ReportCardGroup
}

function ReportCardRow({ row }: ReportCardRowProps) {
  const m = useMessages(reportCardMessages)
  return (
    <tr className="border-b border-rule align-top">
      <th scope="row" className="py-3 pr-3 font-normal">
        <span className="block font-semibold">{row.group.course_name}</span>
        <span className="text-[0.88rem] text-ink-2">{row.group.name}</span>
      </th>
      <td className="py-3 pr-3 text-ink-2">{row.lecturer_name ?? '–'}</td>
      <td className="py-3 pr-3 text-right">
        <AverageCell average={row.average} />
      </td>
      <td className="py-3 pr-3 text-right text-[0.88rem] text-ink-2 tabular">
        <span className="block">{m.markedCount(row.marked_count)}</span>
        {row.missing_count > 0 ? <span className="block text-coral-deep">{m.missingCount(row.missing_count)}</span> : null}
      </td>
      <td className="py-3 text-right">
        <AttendanceCell attendance={row.attendance} />
      </td>
    </tr>
  )
}

interface AverageCellProps {
  average: GradeAverage | null
}

function AverageCell({ average }: AverageCellProps) {
  const m = useMessages(reportCardMessages)
  if (!average) return <span className="text-ink-3">{m.nothingMarked}</span>
  const isBelowPass = average.percent < PASS_MARK_PERCENT
  return (
    <>
      <span className={`block font-semibold tabular ${isBelowPass ? 'text-coral-deep' : ''}`}>{formatPercent(average.percent)}</span>
      <span className="text-[0.82rem] text-ink-3 tabular">
        {average.points} / {average.max_points}
        {isBelowPass ? m.belowPass : ''}
      </span>
    </>
  )
}

interface AttendanceCellProps {
  attendance: StudentAttendanceSummary
}

function AttendanceCell({ attendance }: AttendanceCellProps) {
  const m = useMessages(reportCardMessages)
  if (attendance.rate === null) return <span className="text-ink-3">{m.noRegisters}</span>
  return (
    <>
      <span className="block font-semibold tabular">{formatPercent(attendance.rate)}</span>
      <span className="text-[0.82rem] text-ink-3 tabular">
        {m.attendanceCounts({ present: attendance.present, late: attendance.tardy, absent: attendance.absent })}
      </span>
    </>
  )
}
