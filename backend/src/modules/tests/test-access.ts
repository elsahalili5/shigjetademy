// Who reaches a test and who changes it, shared by paper and online tests. Who reaches a group is the rule of groups/space-access: staff every group, a lecturer
// the groups they teach today and a student the groups they are enrolled in. The group's lecturers, the owner and admins with MANAGE_TESTS (checked by the route)
// set, change and remove tests. An archived group is read-only.
import type { Space } from '@shigjetademy/shared/spaces'
import type { Test, TestResult } from '@shigjetademy/shared/tests'
import type { Prisma } from '@generated/prisma/client.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { findViewerStudent, loadViewerGroups } from '@modules/groups/space-access.ts'
import type { SpaceViewer } from '@modules/groups/space-access.ts'

export const testSelect = {
  id: true,
  group_id: true,
  title: true,
  description: true,
  format: true,
  held_at: true,
  closes_at: true,
  time_limit_minutes: true,
  max_points: true,
  released_at: true,
  created_at: true,
  updated_at: true,
  author_membership_id: true,
  author: { select: { user: { select: { first_name: true, last_name: true } } } },
  group: { select: { id: true, name: true, status: true, course: { select: { name: true } } } },
  _count: { select: { questions: true } },
} as const satisfies Prisma.TestSelect

export type StoredTest = Prisma.TestGetPayload<{ select: typeof testSelect }>

export const testStudentSelect = { id: true, first_name: true, last_name: true, student_number: true } as const satisfies Prisma.StudentSelect

/** Holds the test's row until the transaction ends, so a question save, a student's start, a window change and a release run one at a time */
export const lockTest = async ({ tx, testId }: { tx: Prisma.TransactionClient; testId: string }) => {
  await tx.$queryRaw`SELECT id FROM "Test" WHERE id = ${testId}::uuid FOR UPDATE`
}

export const resultSelect = { points: true, is_absent: true, feedback: true, recorded_at: true } as const satisfies Prisma.TestResultSelect

export type StoredResult = Prisma.TestResultGetPayload<{ select: typeof resultSelect }>

export type ViewerScope = {
  organizationId: string
  viewer: SpaceViewer
}

export type GroupScope = ViewerScope & {
  groupId: string
}

export type TestScope = ViewerScope & {
  testId: string
}

export const NOT_FOUND = 'Test not found'

const NOT_SETTER = 'You can only set tests for the groups you teach.'

/** Lecturers and staff (the owner, and admins the route let in with MANAGE_TESTS) set tests; students read their own results */
export const isSetter = (viewer: SpaceViewer) => viewer.role === 'OWNER' || viewer.role === 'ADMIN' || viewer.role === 'LECTURER'

export const isArchived = (test: StoredTest) => test.group.status === 'ARCHIVED'

export const findGroup = ({ groups, groupId }: { groups: Space[]; groupId: string }) => groups.find((group) => group.id === groupId) ?? null

type TestView = {
  test: StoredTest
  viewer: SpaceViewer
}

/** A setter who reaches the group changes and removes its tests, until the group is archived */
const isManager = ({ test, viewer }: TestView) => isSetter(viewer) && !isArchived(test)

export const toTest = ({ test, viewer }: TestView): Test => ({
  id: test.id,
  group: { id: test.group.id, name: test.group.name, course_name: test.group.course.name },
  title: test.title,
  description: test.description,
  format: test.format,
  held_at: test.held_at.toISOString(),
  closes_at: test.closes_at?.toISOString() ?? null,
  time_limit_minutes: test.time_limit_minutes,
  max_points: test.max_points,
  released_at: test.released_at?.toISOString() ?? null,
  question_count: test._count.questions,
  author: { membership_id: test.author_membership_id, first_name: test.author.user.first_name, last_name: test.author.user.last_name },
  created_at: test.created_at.toISOString(),
  updated_at: test.updated_at.toISOString(),
  can_edit: isManager({ test, viewer }),
  can_remove: isManager({ test, viewer }),
})

export const toResult = (result: StoredResult): TestResult => ({ points: result.points, is_absent: result.is_absent, feedback: result.feedback, recorded_at: result.recorded_at.toISOString() })

const NOT_STUDENT = 'Only students read their own tests.'

/** The viewer's active student record; a student login without one has no tests */
export const requireViewerStudent = async ({ organizationId, viewer }: ViewerScope) => {
  if (viewer.role !== 'STUDENT') throw new HttpError(403, NOT_STUDENT)
  const student = await findViewerStudent({ organizationId, viewer })
  if (!student) throw new HttpError(403, NOT_STUDENT)
  return student
}

export const requireSetter = (viewer: SpaceViewer) => {
  if (!isSetter(viewer)) throw new HttpError(403, NOT_SETTER)
}

/** The group exists in the organization (404 otherwise), the viewer sets there (403 otherwise) and it is not archived (403) */
export const requireSettableGroup = async ({ organizationId, viewer, groupId }: GroupScope) => {
  if ((await prisma.group.count({ where: { id: groupId, organization_id: organizationId } })) === 0) throw new HttpError(404, 'Group not found')
  const group = findGroup({ groups: await loadViewerGroups({ organizationId, viewer }), groupId })
  if (!group || !isSetter(viewer)) throw new HttpError(403, NOT_SETTER)
  if (group.is_archived) throw new HttpError(403, 'This group is archived, so it takes no new tests.')
}

/** The test for someone who reaches its group; 404 for everyone else */
export const findReachableTest = async ({ organizationId, viewer, testId }: TestScope) => {
  const test = await prisma.test.findFirst({ where: { id: testId, organization_id: organizationId }, select: testSelect })
  if (!test) throw new HttpError(404, NOT_FOUND)
  if (!findGroup({ groups: await loadViewerGroups({ organizationId, viewer }), groupId: test.group_id })) throw new HttpError(404, NOT_FOUND)
  return test
}

/** The test for a setter of its group to change; 403 for its students, and for everyone once the group is archived */
export const findManagedTest = async (scope: TestScope) => {
  const test = await findReachableTest(scope)
  if (!isSetter(scope.viewer)) throw new HttpError(403, 'Only the group’s lecturers and staff change tests.')
  if (isArchived(test)) throw new HttpError(403, 'This group is archived, so its tests can’t be changed.')
  return test
}

const NOT_ONLINE = 'This is a paper test, so it has no questions or attempts.'

/** An online test only; a paper one has no questions or attempts (409) */
export const requireOnline = (test: StoredTest) => {
  if (test.format !== 'ONLINE') throw new HttpError(409, NOT_ONLINE)
}
