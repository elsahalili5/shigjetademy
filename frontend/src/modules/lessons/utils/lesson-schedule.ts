import type { LessonPlan, LessonScheduleItem } from '@shigjetademy/shared/lesson-plans'

/** Upcoming: today and the next four weeks. Earlier: the four weeks before today, newest first */
export const LESSON_SCHEDULE_VIEWS = ['UPCOMING', 'EARLIER'] as const

export type LessonScheduleView = (typeof LESSON_SCHEDULE_VIEWS)[number]

const WEEKS_SHOWN = 4

const MS_PER_DAY = 86_400_000

/** A calendar day moved by whole days, worked in UTC so it never shifts across a clock change */
const addDaysToDay = ({ day, days }: { day: string; days: number }) => new Date(Date.parse(`${day}T00:00:00.000Z`) + days * MS_PER_DAY).toISOString().slice(0, 10)

type GetScheduleRangeParams = {
  view: LessonScheduleView
  /** 'YYYY-MM-DD' in the organization's time zone */
  today: string
}

/** The days a view covers, first and last included */
export const getScheduleRange = ({ view, today }: GetScheduleRangeParams) => {
  switch (view) {
    case 'UPCOMING':
      return { from: today, to: addDaysToDay({ day: today, days: WEEKS_SHOWN * 7 - 1 }) }
    case 'EARLIER':
      return { from: addDaysToDay({ day: today, days: -WEEKS_SHOWN * 7 }), to: addDaysToDay({ day: today, days: -1 }) }
    default: {
      const unknown: never = view
      throw new Error(`Unknown lesson view: ${String(unknown)}`)
    }
  }
}

type GroupByDayParams = {
  lessons: LessonScheduleItem[]
  /** Earlier lessons read newest first, upcoming ones soonest first */
  isNewestFirst: boolean
}

/** The lessons under their day, in the order the view reads */
export const groupLessonsByDay = ({ lessons, isNewestFirst }: GroupByDayParams) => {
  const days = new Map<string, LessonScheduleItem[]>()
  for (const lesson of lessons) days.set(lesson.date, [...(days.get(lesson.date) ?? []), lesson])
  const grouped = [...days.entries()].map(([day, items]) => ({ day, lessons: items }))
  return isNewestFirst ? grouped.toReversed() : grouped
}

/** One lesson among all those listed: a group has one lesson per day and start */
export const getLessonKey = (lesson: Pick<LessonScheduleItem, 'group_id' | 'date' | 'start_time'>) => `${lesson.group_id}/${lesson.date}/${lesson.start_time}`

/** The listed lesson with its plan's latest state, after a save */
export const withSavedPlan = ({ lesson, plan }: { lesson: LessonScheduleItem; plan: Pick<LessonPlan, 'topic' | 'covered'> }): LessonScheduleItem => ({ ...lesson, has_topic: !!plan.topic, is_covered: !!plan.covered })
