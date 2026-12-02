import { describe, expect, it } from 'vitest'
import type { RescheduledLesson } from '@shigjetademy/shared/groups'
import { buildStudentAssignment, buildStudentTest, TIMETABLE_GROUP } from '#/test/timetable-fixtures'
import { addDays, getTimetableWeek, getWeekStartDay } from './timetable-week'

// Wednesday 4 November 2026
const TODAY = '2026-11-04'
const TIME_ZONE = 'Europe/Belgrade'

const MOVED_LESSON: RescheduledLesson = {
  id: 'move-1',
  group: { id: 'group-a', name: 'Group A', course: 'Mathematics' },
  original_date: '2026-11-02',
  original_start_time: '17:00',
  new_date: '2026-11-03',
  new_start_time: '16:00',
  new_end_time: '17:30',
}

type WeekOverrides = Partial<Parameters<typeof getTimetableWeek>[0]>

const getWeek = (overrides: WeekOverrides = {}) =>
  getTimetableWeek({ groups: [TIMETABLE_GROUP], rescheduledLessons: [], assignments: [], tests: [], weekStart: 'MONDAY', weekOffset: 0, today: TODAY, timeZone: TIME_ZONE, ...overrides })

describe('getWeekStartDay', () => {
  it('starts on the organization’s first day of the week, before or on today', () => {
    expect(getWeekStartDay({ today: TODAY, weekStart: 'MONDAY', weekOffset: 0 })).toBe('2026-11-02')
    expect(getWeekStartDay({ today: TODAY, weekStart: 'SUNDAY', weekOffset: 0 })).toBe('2026-11-01')
    expect(getWeekStartDay({ today: '2026-11-02', weekStart: 'MONDAY', weekOffset: 0 })).toBe('2026-11-02')
  })

  it('moves by whole weeks', () => {
    expect(getWeekStartDay({ today: TODAY, weekStart: 'MONDAY', weekOffset: 1 })).toBe('2026-11-09')
    expect(getWeekStartDay({ today: TODAY, weekStart: 'MONDAY', weekOffset: -1 })).toBe('2026-10-26')
  })
})

describe('addDays', () => {
  it('crosses month and year ends', () => {
    expect(addDays({ day: '2026-12-31', days: 1 })).toBe('2027-01-01')
    expect(addDays({ day: '2026-03-01', days: -1 })).toBe('2026-02-28')
  })
})

describe('getTimetableWeek', () => {
  it('returns seven dated days and marks today', () => {
    const week = getWeek()

    expect(week.map((day) => day.day)).toEqual(['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08'])
    expect(week.map((day) => day.weekday)[0]).toBe('MONDAY')
    expect(week.filter((day) => day.isToday).map((day) => day.day)).toEqual(['2026-11-04'])
  })

  it('puts regular lessons on their weekday', () => {
    const week = getWeek()

    expect(week[0]?.items).toEqual([expect.objectContaining({ kind: 'lesson', groupName: 'Group A', startTime: '17:00', endTime: '18:30', room: 'Room 101', lecturer: 'Arben Hoxha', isMoved: false })])
    expect(week[1]?.items).toEqual([])
    expect(week[2]?.items).toEqual([expect.objectContaining({ kind: 'lesson', startTime: '09:00' })])
  })

  it('moves a rescheduled lesson off its original day onto the new one', () => {
    const week = getWeek({ rescheduledLessons: [MOVED_LESSON] })

    expect(week[0]?.items).toEqual([])
    expect(week[1]?.items).toEqual([expect.objectContaining({ kind: 'lesson', startTime: '16:00', endTime: '17:30', room: 'Room 101', isMoved: true })])
  })

  it('shows assignments due and tests held on their day in the organization’s time zone, with their time', () => {
    // 23:30 UTC on Thursday is already Friday in Belgrade
    const assignments = [buildStudentAssignment({ id: 'a1', title: 'Essay', dueAt: '2026-11-05T23:30:00.000Z', status: 'HANDED_IN' })]
    const tests = [buildStudentTest({ id: 't1', title: 'Fractions test', heldAt: '2026-11-06T09:00:00.000Z' })]

    const week = getWeek({ assignments, tests })

    expect(week[3]?.items).toEqual([])
    expect(week[4]?.items).toEqual([
      expect.objectContaining({ kind: 'assignment', title: 'Essay', startTime: '00:30', status: 'HANDED_IN' }),
      expect.objectContaining({ kind: 'test', title: 'Fractions test', startTime: '10:00' }),
    ])
  })

  it('leaves out lessons, assignments and tests of other weeks, and follows the week offset', () => {
    const assignments = [buildStudentAssignment({ id: 'a1', title: 'Essay', dueAt: '2026-11-12T10:00:00.000Z' })]

    expect(getWeek({ assignments }).flatMap((day) => day.items).some((item) => item.kind === 'assignment')).toBe(false)
    expect(getWeek({ assignments, weekOffset: 1 }).flatMap((day) => day.items).some((item) => item.kind === 'assignment')).toBe(true)
  })

  it('orders a day by time', () => {
    const assignments = [buildStudentAssignment({ id: 'a1', title: 'Early essay', dueAt: '2026-11-04T06:00:00.000Z' })]

    const wednesday = getWeek({ assignments })[2]

    expect(wednesday?.items.map((item) => item.startTime)).toEqual(['07:00', '09:00'])
  })
})
