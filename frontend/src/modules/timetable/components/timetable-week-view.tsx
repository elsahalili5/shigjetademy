import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { RescheduledLesson } from '@shigjetademy/shared/groups'
import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import type { MySchoolGroup } from '@shigjetademy/shared/students'
import type { StudentTest } from '@shigjetademy/shared/tests'
import { useFormatDay } from '#/lib/use-format-date'
import { addDays, getTimetableWeek, getWeekStartDay } from '../utils/timetable-week'
import { TimetableDayColumn } from './timetable-day-column'
import { useMessages } from '#/lib/i18n'
import { timetableWeekViewMessages } from './timetable-week-view.messages'

const DAYS_IN_WEEK = 7

interface TimetableWeekViewProps {
  groups: MySchoolGroup[]
  rescheduledLessons: RescheduledLesson[]
  assignments: StudentAssignment[]
  tests: StudentTest[]
  /** The organization's week, so the timetable starts on its first day */
  weekStart: WeekStart
  timeZone: string
}

/** One student's week by day, with week navigation: lessons, lessons moved onto a day, assignments due and tests held */
export function TimetableWeekView({ groups, rescheduledLessons, assignments, tests, weekStart, timeZone }: TimetableWeekViewProps) {
  const m = useMessages(timetableWeekViewMessages)
  const [weekOffset, setWeekOffset] = useState(0)
  const formatDay = useFormatDay()

  const today = todayIn(timeZone)
  const firstDay = getWeekStartDay({ today, weekStart, weekOffset })
  const lastDay = addDays({ day: firstDay, days: DAYS_IN_WEEK - 1 })
  const days = getTimetableWeek({ groups, rescheduledLessons, assignments, tests, weekStart, weekOffset, today, timeZone })

  const handlePreviousWeek = () => setWeekOffset((offset) => offset - 1)
  const handleThisWeek = () => setWeekOffset(0)
  const handleNextWeek = () => setWeekOffset((offset) => offset + 1)

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button type="button" className="button button--ghost grid size-11 place-items-center px-0" aria-label={m.previousWeek} onClick={handlePreviousWeek}>
            <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={handleThisWeek} disabled={weekOffset === 0}>
            {m.thisWeek}
          </button>
          <button type="button" className="button button--ghost grid size-11 place-items-center px-0" aria-label={m.nextWeek} onClick={handleNextWeek}>
            <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
        <p className="tabular font-semibold" aria-live="polite">
          {formatDay(firstDay)} – {formatDay(lastDay)}
        </p>
      </div>
      <ol className="grid grid-cols-7 gap-3 max-[1180px]:grid-cols-1" aria-label={m.weeklyTimetable}>
        {days.map((day) => (
          <TimetableDayColumn key={day.day} day={day} />
        ))}
      </ol>
    </>
  )
}
