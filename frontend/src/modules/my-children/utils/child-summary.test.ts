import { describe, expect, it } from 'vitest'
import { buildStudentAssignment, buildStudentTest } from '#/test/timetable-fixtures'
import { getChildSummary } from './child-summary'

const NOW = new Date('2026-11-04T10:00:00.000Z')

describe('getChildSummary', () => {
  it('has nothing to report for a child with no work', () => {
    expect(getChildSummary({ todayItems: [], assignments: [], tests: [], now: NOW })).toEqual({ today: [], dueSoon: [], toDoCount: 0, overdueCount: 0, nextTest: null })
  })

  it('lists work not handed in, soonest due first, and counts the overdue apart from the rest', () => {
    const assignments = [
      buildStudentAssignment({ id: 'later', title: 'Later', dueAt: '2026-11-20T10:00:00.000Z' }),
      buildStudentAssignment({ id: 'missed', title: 'Missed', dueAt: '2026-10-30T10:00:00.000Z' }),
      buildStudentAssignment({ id: 'soon', title: 'Soon', dueAt: '2026-11-06T10:00:00.000Z' }),
      buildStudentAssignment({ id: 'done', title: 'Done', dueAt: '2026-11-05T10:00:00.000Z', status: 'HANDED_IN' }),
    ]

    const summary = getChildSummary({ todayItems: [], assignments, tests: [], now: NOW })

    expect(summary.dueSoon.map((assignment) => assignment.id)).toEqual(['missed', 'soon', 'later'])
    expect(summary.overdueCount).toBe(1)
    expect(summary.toDoCount).toBe(2)
  })

  it('shows at most three assignments', () => {
    const assignments = ['a', 'b', 'c', 'd'].map((id, index) => buildStudentAssignment({ id, title: id, dueAt: `2026-11-1${index}T10:00:00.000Z` }))

    expect(getChildSummary({ todayItems: [], assignments, tests: [], now: NOW }).dueSoon).toHaveLength(3)
  })

  it('picks the next test not held yet', () => {
    const tests = [
      buildStudentTest({ id: 'past', title: 'Past', heldAt: '2026-10-20T09:00:00.000Z' }),
      buildStudentTest({ id: 'far', title: 'Far', heldAt: '2026-12-01T09:00:00.000Z' }),
      buildStudentTest({ id: 'next', title: 'Next', heldAt: '2026-11-12T09:00:00.000Z' }),
    ]

    expect(getChildSummary({ todayItems: [], assignments: [], tests, now: NOW }).nextTest?.id).toBe('next')
  })
})
