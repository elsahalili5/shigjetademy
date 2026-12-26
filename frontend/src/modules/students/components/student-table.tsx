import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { todayDay } from '@shigjetademy/shared/calendar-day'
import { getStudentName } from '@shigjetademy/shared/students'
import type { Student } from '@shigjetademy/shared/students'
import { ROW_LINK_CLASS } from '#/lib/row-click'
import { useFormatDay } from '#/lib/use-format-date'
import { getAge } from '../utils/age'
import { StudentLoginStatus } from './student-login-status'
import type { Age } from '../utils/age'
import { useMessages } from '#/lib/i18n'
import { studentTableMessages } from './student-table.messages'

const AGE_FORMATTERS = {
  year: new Intl.NumberFormat(undefined, { style: 'unit', unit: 'year', unitDisplay: 'long' }),
  month: new Intl.NumberFormat(undefined, { style: 'unit', unit: 'month', unitDisplay: 'long' }),
} as const satisfies Record<Age['unit'], Intl.NumberFormat>

const formatAge = (dateOfBirth: string) => {
  const age = getAge({ dateOfBirth, today: todayDay() })
  return AGE_FORMATTERS[age.unit].format(age.value)
}

const HEADER_CELL_CLASS = 'px-5 py-3 text-left text-[0.87rem] font-[650] text-ink-3'

const CELL_CLASS = 'px-5 py-3.5 align-middle'

// Phones keep the name and the actions; the number shows under the name instead
const WIDE_ONLY_CLASS = 'max-[640px]:hidden'

interface StudentTableProps {
  students: Student[]
  renderActions: (student: Student) => ReactNode
}

export function StudentTable({ students, renderActions }: StudentTableProps) {
  const m = useMessages(studentTableMessages)
  const formatDay = useFormatDay()
  return (
    // Scrolls sideways on narrow screens, so the row actions never wrap
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label={m.students}>
        <thead className="border-b border-rule">
          <tr>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.name}
            </th>
            <th scope="col" className={`${HEADER_CELL_CLASS} ${WIDE_ONLY_CLASS}`}>
              {m.studentNumber}
            </th>
            <th scope="col" className={`${HEADER_CELL_CLASS} ${WIDE_ONLY_CLASS}`}>
              {m.age}
            </th>
            <th scope="col" className={`${HEADER_CELL_CLASS} ${WIDE_ONLY_CLASS}`}>
              {m.enrolledOn}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.login}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              <span className="sr-only">{m.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id} className="border-b border-rule last:border-b-0">
              <td className={CELL_CLASS}>
                <span className="grid leading-tight">
                  <Link to="/dashboard/students/$studentId" params={{ studentId: student.id }} className={ROW_LINK_CLASS}>
                    {getStudentName(student)}
                  </Link>
                  <span className="tabular hidden text-[0.88rem] text-ink-3 max-[640px]:block">{student.student_number}</span>
                </span>
              </td>
              <td className={`${CELL_CLASS} tabular ${WIDE_ONLY_CLASS}`}>{student.student_number}</td>
              <td className={`${CELL_CLASS} ${WIDE_ONLY_CLASS}`}>{student.date_of_birth ? formatAge(student.date_of_birth) : <span className="text-ink-3">{m.notRecorded}</span>}</td>
              <td className={`${CELL_CLASS} tabular ${WIDE_ONLY_CLASS}`}>{formatDay(student.enrolled_on)}</td>
              <td className={CELL_CLASS}>
                <StudentLoginStatus student={student} />
              </td>
              <td className={`${CELL_CLASS} w-px text-right whitespace-nowrap`}>{renderActions(student)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
