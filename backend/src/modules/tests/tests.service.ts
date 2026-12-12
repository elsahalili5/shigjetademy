// Paper and online tests set for one group. Who reaches a test, and who changes it, is the rule of test-access.
// A paper test's results are typed into its sheet; an online test's come from its students' attempts once released (test-marking).
// An archived group is read-only: its tests stay readable, and nothing is set, changed or removed.
import type { StudentTest, Test, TestGroup, TestSheet, TestSheetRow } from '@shigjetademy/shared/tests'
import type { Space } from '@shigjetademy/shared/spaces'
import type { Prisma } from '@generated/prisma/client.ts'
import { HttpError, refuseField } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { activeEnrolments } from '@modules/groups/group-selects.ts'
import { loadViewerGroups } from '@modules/groups/space-access.ts'
import { NotificationEvents } from '@modules/notifications/notification-events.ts'
import type { SpaceViewer } from '@modules/groups/space-access.ts'
import {
  findGroup,
  findManagedTest,
  findReachableTest,
  isSetter,
  lockTest,
  requireSettableGroup,
  requireSetter,
  requireViewerStudent,
  resultSelect,
  testSelect,
  testStudentSelect,
  toResult,
  toTest,
} from './test-access.ts'
import type { GroupScope, StoredResult, StoredTest, TestScope, ViewerScope } from './test-access.ts'
import { attemptSelect, toAttemptSummary, toStudentAttemptSummary } from './test-attempt-view.ts'
import type { StoredAttempt } from './test-attempt-view.ts'
import type { CreateTestData, RecordTestResultsInput, UpdateTestData } from './tests.types.ts'

/** A group lists this many tests at most */
const LIST_LIMIT = 500

const toTestGroup = ({ group, viewer }: { group: Space; viewer: SpaceViewer }): TestGroup => ({
  id: group.id,
  name: group.name,
  course_name: group.course_name ?? '',
  is_archived: group.is_archived,
  can_set: group.can_post && isSetter(viewer),
})

type SheetStudent = Prisma.StudentGetPayload<{ select: typeof testStudentSelect }> & { test_results: StoredResult[]; test_attempts: StoredAttempt[] }

const toSheetRow = ({ student: { test_results: results, test_attempts: attempts, ...student }, test, now }: { student: SheetStudent; test: StoredTest; now: Date }): TestSheetRow => ({
  student,
  result: results[0] ? toResult(results[0]) : null,
  attempt: attempts[0] ? toAttemptSummary({ attempt: attempts[0], test, now }) : null,
})

type RequireWindowChangeParams = {
  tx: Prisma.TransactionClient
  testId: string
  data: UpdateTestData
}

const sameTime = (first: Date | null, second: string | null) => (first?.getTime() ?? null) === (second === null ? null : Date.parse(second))

/** Once released, an online test's times stay, so no finished attempt reopens. Once a student has started, the window only gets longer, so no attempt ends early. */
const requireWindowChangeAllowed = async ({ tx, testId, data }: RequireWindowChangeParams) => {
  await lockTest({ tx, testId })
  const saved = await tx.test.findUniqueOrThrow({ where: { id: testId }, select: { held_at: true, closes_at: true, time_limit_minutes: true, released_at: true, _count: { select: { attempts: true } } } })
  const isSameWindow = sameTime(saved.held_at, data.held_at) && sameTime(saved.closes_at, data.closes_at) && saved.time_limit_minutes === data.time_limit_minutes
  if (isSameWindow) return
  if (saved.released_at) throw new HttpError(409, 'The results are released, so the test’s times can’t change.')
  if (saved._count.attempts === 0) return
  const closesEarlier = saved.closes_at !== null && data.closes_at !== null && Date.parse(data.closes_at) < saved.closes_at.getTime()
  const limitShorter = data.time_limit_minutes !== null && (saved.time_limit_minutes === null || data.time_limit_minutes < saved.time_limit_minutes)
  if (!sameTime(saved.held_at, data.held_at) || closesEarlier || limitShorter) throw new HttpError(409, 'Students have started, so the test can only close later or get more time.')
}

type RequireMaxAboveGivenParams = {
  db: Prisma.TransactionClient
  testId: string
  maxPoints: number
}

/** Lowering the max below points already given would leave results over it; read in the transaction that saves the max */
const requireMaxAboveGiven = async ({ db, testId, maxPoints }: RequireMaxAboveGivenParams) => {
  const highest = await db.testResult.aggregate({ where: { test_id: testId }, _max: { points: true } })
  const given = highest._max.points
  if (given !== null && given > maxPoints) throw refuseField({ field: 'max_points', status: 400, message: `A student already has ${given} points; the max can’t go below that.` })
}

/** Every actively enrolled student of the group, by name, with their result on the test */
const loadSheetRows = async ({ organizationId, test }: { organizationId: string; test: StoredTest }) => {
  const students = await prisma.student.findMany({
    where: { organization_id: organizationId, status: 'ACTIVE', group_enrolments: { some: { group_id: test.group_id, ...activeEnrolments } } },
    orderBy: [{ last_name: 'asc' }, { first_name: 'asc' }],
    select: { ...testStudentSelect, test_results: { where: { test_id: test.id }, select: resultSelect }, test_attempts: { where: { test_id: test.id }, select: attemptSelect } },
  })
  const now = new Date()
  return students.map((student) => toSheetRow({ student, test, now }))
}

const NOT_ENROLLED = 'Only the group’s enrolled students get results.'

type CheckEntriesParams = {
  entries: RecordTestResultsInput['results']
  enrolledIds: Set<string>
  maxPoints: number
}

/** Every student on the sheet is actively enrolled in the group, and no points go over the max */
const checkEntries = ({ entries, enrolledIds, maxPoints }: CheckEntriesParams) => {
  if (entries.some((item) => !enrolledIds.has(item.student_id))) throw refuseField({ field: 'results', status: 400, message: NOT_ENROLLED })
  if (entries.some((item) => item.points !== null && item.points > maxPoints)) throw refuseField({ field: 'results', status: 400, message: `Points can be at most ${maxPoints}.` })
}

/** A paper test keeps its own max and has no window; an online test's max follows its questions, so it is left alone here */
const detailColumns = (data: UpdateTestData) => {
  const common = { title: data.title, description: data.description || null, held_at: new Date(data.held_at) }
  if (data.format === 'ONLINE') return { ...common, closes_at: data.closes_at ? new Date(data.closes_at) : null, time_limit_minutes: data.time_limit_minutes ?? null }
  return { ...common, closes_at: null, time_limit_minutes: null, max_points: data.max_points ?? 0 }
}

export const TestService = {
  listGroups: async (scope: ViewerScope): Promise<TestGroup[]> => (await loadViewerGroups(scope)).map((group) => toTestGroup({ group, viewer: scope.viewer })),

  // Soonest first; a group the viewer doesn't reach answers 404, as one that doesn't exist
  list: async ({ organizationId, viewer, groupId }: GroupScope): Promise<Test[]> => {
    requireSetter(viewer)
    if (!findGroup({ groups: await loadViewerGroups({ organizationId, viewer }), groupId })) throw new HttpError(404, 'Group not found')
    const tests = await prisma.test.findMany({ where: { organization_id: organizationId, group_id: groupId }, orderBy: [{ held_at: 'asc' }, { title: 'asc' }], take: LIST_LIMIT, select: testSelect })
    return tests.map((test) => toTest({ test, viewer }))
  },

  create: async ({ organizationId, viewer, data }: ViewerScope & { data: CreateTestData }): Promise<Test> => {
    await requireSettableGroup({ organizationId, viewer, groupId: data.group_id })
    // Visible to the group's students the moment it is saved, so they are told in the same transaction
    const test = await prisma.$transaction(async (tx) => {
      const created = await tx.test.create({
        data: { organization_id: organizationId, group_id: data.group_id, author_membership_id: viewer.membershipId, format: data.format, max_points: 0, ...detailColumns(data) },
        select: testSelect,
      })
      await NotificationEvents.testSet({
        tx,
        organizationId,
        actorMembershipId: viewer.membershipId,
        test: { id: created.id, title: created.title, groupId: created.group_id, groupName: created.group.name },
      })
      return created
    })
    return toTest({ test, viewer })
  },

  update: async ({ data, ...scope }: TestScope & { data: UpdateTestData }): Promise<Test> => {
    const current = await findManagedTest(scope)
    if (data.format !== current.format) throw refuseField({ field: 'format', status: 400, message: 'A test stays paper or online once it is set.' })
    const test = await prisma.$transaction(async (tx) => {
      if (current.format === 'PAPER') await requireMaxAboveGiven({ db: tx, testId: current.id, maxPoints: data.max_points ?? 0 })
      else await requireWindowChangeAllowed({ tx, testId: current.id, data })
      return tx.test.update({ where: { id: current.id }, data: detailColumns(data), select: testSelect })
    })
    return toTest({ test, viewer: scope.viewer })
  },

  // Its results go with it
  remove: async (scope: TestScope): Promise<{ id: string }> => {
    const test = await findManagedTest(scope)
    await prisma.test.delete({ where: { id: test.id } })
    return { id: test.id }
  },

  // For the group's setters: every actively enrolled student, by name, with their result
  getSheet: async (scope: TestScope): Promise<TestSheet> => {
    requireSetter(scope.viewer)
    const test = await findReachableTest(scope)
    return { ...toTest({ test, viewer: scope.viewer }), rows: await loadSheetRows({ organizationId: scope.organizationId, test }) }
  },

  // The whole sheet in one go: points or absent saves a result, neither clears it; students left off the sheet keep theirs
  recordResults: async ({ data, ...scope }: TestScope & { data: RecordTestResultsInput }): Promise<TestSheet> => {
    const current = await findManagedTest(scope)
    if (current.format === 'ONLINE') throw new HttpError(409, 'An online test’s results come from its students’ answers; release them from the test.')
    const recordedAt = new Date()
    const test = await prisma.$transaction(async (tx) => {
      // Read with the save, so a max lowered meanwhile is the one checked
      const { max_points: maxPoints } = await tx.test.findUniqueOrThrow({ where: { id: current.id }, select: { max_points: true } })
      const enrolled = await tx.student.findMany({
        where: { organization_id: scope.organizationId, status: 'ACTIVE', group_enrolments: { some: { group_id: current.group_id, ...activeEnrolments } } },
        select: { id: true },
      })
      checkEntries({ entries: data.results, enrolledIds: new Set(enrolled.map((student) => student.id)), maxPoints })
      const cleared = data.results.filter((item) => item.points === null && !item.is_absent).map((item) => item.student_id)
      await tx.testResult.deleteMany({ where: { test_id: current.id, student_id: { in: cleared } } })
      const saved: { id: string; studentId: string }[] = []
      for (const item of data.results.filter((result) => !cleared.includes(result.student_id))) {
        const columns = { points: item.points, is_absent: item.is_absent, feedback: item.feedback || null, recorded_at: recordedAt, recorded_by_membership_id: scope.viewer.membershipId }
        const result = await tx.testResult.upsert({
          where: { test_id_student_id: { test_id: current.id, student_id: item.student_id } },
          create: { organization_id: scope.organizationId, test_id: current.id, student_id: item.student_id, ...columns },
          update: columns,
          select: { id: true },
        })
        saved.push({ id: result.id, studentId: item.student_id })
      }
      await NotificationEvents.testResultsRecorded({ tx, organizationId: scope.organizationId, actorMembershipId: scope.viewer.membershipId, testTitle: current.title, results: saved })
      return tx.test.findUniqueOrThrow({ where: { id: current.id }, select: testSelect })
    })
    return { ...toTest({ test, viewer: scope.viewer }), rows: await loadSheetRows({ organizationId: scope.organizationId, test }) }
  },

  // Across all the student's groups, soonest first, each with their own result only
  listMine: async ({ organizationId, viewer }: ViewerScope): Promise<StudentTest[]> => {
    const student = await requireViewerStudent({ organizationId, viewer })
    const groupIds = (await loadViewerGroups({ organizationId, viewer })).map((group) => group.id)
    const tests = await prisma.test.findMany({
      where: { organization_id: organizationId, group_id: { in: groupIds } },
      orderBy: [{ held_at: 'asc' }, { title: 'asc' }],
      take: LIST_LIMIT,
      select: { ...testSelect, results: { where: { student_id: student.id }, select: resultSelect }, attempts: { where: { student_id: student.id }, select: attemptSelect } },
    })
    const now = new Date()
    return tests.map(({ results, attempts, ...test }) => ({
      ...toTest({ test, viewer }),
      // An online test's results reach the student only once released
      result: results[0] && (test.format === 'PAPER' || test.released_at) ? toResult(results[0]) : null,
      attempt: attempts[0] ? toStudentAttemptSummary({ attempt: attempts[0], test, now }) : null,
    }))
  },
}
