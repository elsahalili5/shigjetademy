import { describe, expect, it } from 'vitest'
import { buildStudentAssignment } from '#/test/timetable-fixtures'
import { getWorkSummary } from './work-summary'

const NOW = new Date('2026-11-04T10:00:00.000Z')

describe('getWorkSummary', () => {
  it('counts nothing for no assignments', () => {
    expect(getWorkSummary({ assignments: [], now: NOW })).toEqual({ toDo: 0, overdue: 0, handedIn: 0, marked: 0 })
  })

  it('splits work not handed in into still to do and overdue by its due time', () => {
    const assignments = [
      buildStudentAssignment({ id: 'a1', title: 'Later', dueAt: '2026-11-04T10:00:01.000Z' }),
      buildStudentAssignment({ id: 'a2', title: 'Just missed', dueAt: '2026-11-04T09:59:59.000Z' }),
    ]

    expect(getWorkSummary({ assignments, now: NOW })).toEqual({ toDo: 1, overdue: 1, handedIn: 0, marked: 0 })
  })

  it('counts handed in and late hand-ins as waiting for a mark, and marked work apart', () => {
    const assignments = [
      buildStudentAssignment({ id: 'a1', title: 'One', dueAt: '2026-10-01T10:00:00.000Z', status: 'HANDED_IN' }),
      buildStudentAssignment({ id: 'a2', title: 'Two', dueAt: '2026-10-02T10:00:00.000Z', status: 'LATE' }),
      buildStudentAssignment({ id: 'a3', title: 'Three', dueAt: '2026-10-03T10:00:00.000Z', status: 'MARKED' }),
    ]

    expect(getWorkSummary({ assignments, now: NOW })).toEqual({ toDo: 0, overdue: 0, handedIn: 2, marked: 1 })
  })
})
