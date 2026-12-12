import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { StudentTest, StudentTestView, Test, TestAttemptReview, TestQuestionList, TestSheet } from '@shigjetademy/shared/tests'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'

type MemberKey = 'owner' | 'arben' | 'teuta' | 'alba' | 'dren' | 'besa'

const ROLE_OF: Record<MemberKey, 'OWNER' | 'LECTURER' | 'STUDENT'> = {
  owner: 'OWNER',
  arben: 'LECTURER',
  teuta: 'LECTURER',
  alba: 'STUDENT',
  dren: 'STUDENT',
  besa: 'STUDENT',
}

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const HOUR_MS = 3_600_000

const emailOf = (key: MemberKey) => `${key}@oxford.test`

let organizationId: string
let groupAId: string
let groupBId: string
const studentIds = {} as Record<'alba' | 'dren' | 'besa', string>

const base = () => `/api/organizations/${organizationId}/tests`

const authed = (key: MemberKey) => loginAs(emailOf(key))

const call = async ({ key, method, path, body }: { key: MemberKey; method: 'get' | 'post' | 'put'; path: string; body?: object }) => {
  const pending = request(app)[method](`${base()}${path}`).set('Authorization', await authed(key))
  return body ? pending.send(body) : pending
}

const isoFromNow = (hours: number) => new Date(Date.now() + hours * HOUR_MS).toISOString()

const onlineBody = (overrides: object = {}) => ({
  group_id: groupAId,
  title: 'Online quiz',
  description: '',
  format: 'ONLINE',
  held_at: isoFromNow(-1),
  closes_at: isoFromNow(1),
  time_limit_minutes: null,
  ...overrides,
})

const setOnline = async (overrides: object = {}) => {
  const response = await call({ key: 'arben', method: 'post', path: '', body: onlineBody(overrides) })
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data as Test
}

const QUESTIONS = [
  { kind: 'SINGLE_CHOICE', prompt: '2 + 2?', points: 2, options: [{ label: '3', is_correct: false }, { label: '4', is_correct: true }] },
  { kind: 'MULTIPLE_CHOICE', prompt: 'Even numbers?', points: 3, options: [{ label: '2', is_correct: true }, { label: '3', is_correct: false }, { label: '6', is_correct: true }] },
  { kind: 'WRITTEN', prompt: 'Explain why.', points: 5, options: [] },
]

const saveQuestions = async (testId: string, questions: object[] = QUESTIONS) => call({ key: 'arben', method: 'put', path: `/${testId}/questions`, body: { questions } })

/** An online test in group A with the three questions, open now */
const setReadyTest = async (overrides: object = {}) => {
  const test = await setOnline(overrides)
  const saved = await saveQuestions(test.id)
  expect(saved.status, JSON.stringify(saved.body)).toBe(200)
  return { test, questions: (saved.body.data as TestQuestionList).questions }
}

const start = async (key: MemberKey, testId: string) => call({ key, method: 'post', path: `/${testId}/attempt` })

const answer = async ({ key, testId, questionId, selected = [], text = '' }: { key: MemberKey; testId: string; questionId: string; selected?: string[]; text?: string }) =>
  call({ key, method: 'put', path: `/${testId}/attempt/answers/${questionId}`, body: { selected_option_ids: selected, text } })

const submit = async (key: MemberKey, testId: string) => call({ key, method: 'post', path: `/${testId}/attempt/submit` })

const closeTest = async (testId: string) => prisma.test.update({ where: { id: testId }, data: { closes_at: new Date(Date.now() - 1000) } })

const optionId = ({ questions, index, label }: { questions: TestQuestionList['questions']; index: number; label: string }) => {
  const option = questions[index]?.options.find((item) => item.label === label)
  if (!option) throw new Error(`No option ${label} on question ${index}`)
  return option.id
}

/** Alba answers everything right, with a written answer to mark */
const albaTakesTest = async ({ testId, questions }: { testId: string; questions: TestQuestionList['questions'] }) => {
  expect((await start('alba', testId)).status).toBe(200)
  await answer({ key: 'alba', testId, questionId: questions[0].id, selected: [optionId({ questions, index: 0, label: '4' })] })
  await answer({ key: 'alba', testId, questionId: questions[1].id, selected: [optionId({ questions, index: 1, label: '2' }), optionId({ questions, index: 1, label: '6' })] })
  await answer({ key: 'alba', testId, questionId: questions[2].id, text: 'Because it divides by 2.' })
  expect((await submit('alba', testId)).status).toBe(200)
}

beforeEach(async () => {
  const users = {} as Record<MemberKey, { id: string }>
  for (const key of MEMBER_KEYS) {
    users[key] = await createUser({ email: emailOf(key) })
    await prisma.user.update({ where: { id: users[key].id }, data: { first_name: key[0].toUpperCase() + key.slice(1), last_name: 'Person' } })
  }
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key], permissions: [] })),
  })
  organizationId = organization.id
  const mathId = (await createCourse({ organizationId, name: 'Mathematics' })).id
  const yearId = (await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })).id
  const lecturerOf = async (key: MemberKey) =>
    (await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', employment_type: 'FULL_TIME', user_id: users[key].id } })).id
  const studentOf = async (key: MemberKey, number: string) =>
    (await prisma.student.create({ data: { organization_id: organizationId, first_name: key[0].toUpperCase() + key.slice(1), last_name: 'Person', student_number: number, user_id: users[key].id } })).id
  const addGroup = async (name: string, lecturerId: string) => {
    const group = await prisma.group.create({ data: { organization_id: organizationId, course_id: mathId, name, academic_year_id: yearId } })
    await prisma.groupLecturerAssignment.create({ data: { group_id: group.id, lecturer_id: lecturerId, start_date: new Date('2020-01-01') } })
    return group.id
  }
  // Group A (Arben: Alba and Dren) and group B (Teuta: Besa)
  groupAId = await addGroup('Group A', await lecturerOf('arben'))
  groupBId = await addGroup('Group B', await lecturerOf('teuta'))
  studentIds.alba = await studentOf('alba', 'STU-1')
  studentIds.dren = await studentOf('dren', 'STU-2')
  studentIds.besa = await studentOf('besa', 'STU-3')
  await prisma.groupEnrolment.create({ data: { group_id: groupAId, student_id: studentIds.alba, enrolled_on: new Date('2020-01-01') } })
  await prisma.groupEnrolment.create({ data: { group_id: groupAId, student_id: studentIds.dren, enrolled_on: new Date('2020-01-01') } })
  await prisma.groupEnrolment.create({ data: { group_id: groupBId, student_id: studentIds.besa, enrolled_on: new Date('2020-01-01') } })
})

describe('setting an online test', () => {
  it('sets an online test with a window and no max points, starting at 0 points and no questions', async () => {
    const test = await setOnline({ time_limit_minutes: 30 })

    expect(test).toMatchObject({ format: 'ONLINE', time_limit_minutes: 30, max_points: 0, question_count: 0, released_at: null })
    expect(test.closes_at).not.toBeNull()
  })

  it('refuses an online test without a close, or closing before it opens', async () => {
    const withoutClose = await call({ key: 'arben', method: 'post', path: '', body: onlineBody({ closes_at: null }) })
    const closingFirst = await call({ key: 'arben', method: 'post', path: '', body: onlineBody({ held_at: isoFromNow(2), closes_at: isoFromNow(1) }) })

    expect(withoutClose.status).toBe(400)
    expect(withoutClose.body.details.fieldErrors).toMatchObject({ closes_at: ['Choose when the test closes.'] })
    expect(closingFirst.body.details.fieldErrors).toMatchObject({ closes_at: ['The test must close after it opens.'] })
  })

  it('keeps a test paper or online once it is set', async () => {
    const test = await setOnline()

    const response = await call({ key: 'arben', method: 'put', path: `/${test.id}`, body: { title: 'Quiz', description: '', format: 'PAPER', held_at: isoFromNow(1), max_points: 10 } })

    expect(response.status).toBe(400)
    expect(response.body.details.fieldErrors).toMatchObject({ format: ['A test stays paper or online once it is set.'] })
  })

  it('refuses typing results into an online test’s sheet', async () => {
    const test = await setOnline()

    const response = await call({ key: 'arben', method: 'put', path: `/${test.id}/results`, body: { results: [] } })

    expect(response.status).toBe(409)
  })
})

describe('questions', () => {
  it('saves the questions in order and makes the max their points', async () => {
    const { test, questions } = await setReadyTest()

    expect(questions.map((question) => question.prompt)).toEqual(['2 + 2?', 'Even numbers?', 'Explain why.'])
    expect(questions[1].options.map((option) => [option.label, option.is_correct])).toEqual([['2', true], ['3', false], ['6', true]])
    const sheet = (await call({ key: 'arben', method: 'get', path: `/${test.id}` })).body.data as TestSheet
    expect(sheet).toMatchObject({ max_points: 10, question_count: 3 })
  })

  it('refuses a single choice question without exactly one correct option, and a written one with options', async () => {
    const test = await setOnline()

    const response = await saveQuestions(test.id, [
      { kind: 'SINGLE_CHOICE', prompt: 'Pick', points: 1, options: [{ label: 'a', is_correct: true }, { label: 'b', is_correct: true }] },
      { kind: 'WRITTEN', prompt: 'Write', points: 1, options: [{ label: 'a', is_correct: false }] },
    ])

    expect(response.status).toBe(400)
    expect(await prisma.testQuestion.count()).toBe(0)
  })

  it('keeps questions from students and refuses them on a paper test', async () => {
    const { test } = await setReadyTest()
    const paper = await call({ key: 'arben', method: 'post', path: '', body: { group_id: groupAId, title: 'Paper', description: '', held_at: isoFromNow(1), max_points: 10 } })

    expect((await call({ key: 'alba', method: 'get', path: `/${test.id}/questions` })).status).toBe(403)
    expect((await saveQuestions(paper.body.data.id)).status).toBe(409)
  })

  it('locks the questions once a student starts', async () => {
    const { test } = await setReadyTest()
    await start('alba', test.id)

    const response = await saveQuestions(test.id)

    expect(response.status).toBe(409)
    expect((await call({ key: 'arben', method: 'get', path: `/${test.id}/questions` })).body.data.is_locked).toBe(true)
  })
})

describe('taking an online test', () => {
  it('starts once, shows the questions without the correct options, and returns the same attempt when started again', async () => {
    const { test } = await setReadyTest()

    const first = (await start('alba', test.id)).body.data as StudentTestView
    const again = (await start('alba', test.id)).body.data as StudentTestView

    expect(first.attempt).toMatchObject({ status: 'IN_PROGRESS', submitted_at: null })
    expect(again.attempt?.started_at).toBe(first.attempt?.started_at)
    expect(first.attempt?.questions.map((question) => question.correct_option_ids)).toEqual([null, null, null])
    expect(JSON.stringify(first)).not.toContain('is_correct')
    expect(await prisma.testAttempt.count()).toBe(1)
  })

  it('refuses starting before it opens, after it closes, without questions, or from another group', async () => {
    const early = await setOnline({ held_at: isoFromNow(1), closes_at: isoFromNow(2) })
    await saveQuestions(early.id)
    const empty = await setOnline()
    const { test } = await setReadyTest()
    await closeTest(test.id)

    expect((await start('alba', early.id)).body.error).toBe('This test hasn’t opened yet.')
    expect((await start('alba', empty.id)).body.error).toBe('This test has no questions yet.')
    expect((await start('alba', test.id)).body.error).toBe('This test has closed.')
    expect((await start('besa', early.id)).status).toBe(404)
    expect((await start('arben', early.id)).status).toBe(403)
  })

  it('saves answers without showing their marks, and refuses options from elsewhere or two on a single choice', async () => {
    const { test, questions } = await setReadyTest()
    await start('alba', test.id)

    const saved = (await answer({ key: 'alba', testId: test.id, questionId: questions[0].id, selected: [optionId({ questions, index: 0, label: '4' })] })).body.data as StudentTestView
    const twoOnSingle = await answer({ key: 'alba', testId: test.id, questionId: questions[0].id, selected: questions[0].options.map((option) => option.id) })
    const fromElsewhere = await answer({ key: 'alba', testId: test.id, questionId: questions[0].id, selected: [optionId({ questions, index: 1, label: '2' })] })

    expect(saved.attempt?.answers).toEqual([expect.objectContaining({ question_id: questions[0].id, awarded_points: null })])
    expect(twoOnSingle.status).toBe(400)
    expect(fromElsewhere.status).toBe(400)
    expect((await prisma.testAnswer.findFirstOrThrow()).awarded_points).toBe(2)
  })

  it('refuses answers after submitting, and after the time limit runs out', async () => {
    const { test, questions } = await setReadyTest({ time_limit_minutes: 10 })
    await start('alba', test.id)
    await start('dren', test.id)
    await submit('alba', test.id)
    await prisma.testAttempt.updateMany({ where: { student_id: studentIds.dren }, data: { started_at: new Date(Date.now() - 11 * 60_000) } })

    const afterSubmit = await answer({ key: 'alba', testId: test.id, questionId: questions[2].id, text: 'Late' })
    const afterLimit = await answer({ key: 'dren', testId: test.id, questionId: questions[2].id, text: 'Late' })
    const drenView = (await call({ key: 'dren', method: 'get', path: `/${test.id}/attempt` })).body.data as StudentTestView

    expect(afterSubmit.status).toBe(409)
    expect(afterLimit.status).toBe(409)
    expect(drenView.attempt?.status).toBe('SUBMITTED')
  })

  it('shows the attempt on the student’s list and on the setters’ sheet', async () => {
    const { test, questions } = await setReadyTest()
    await albaTakesTest({ testId: test.id, questions })

    const mine = (await call({ key: 'alba', method: 'get', path: '/mine' })).body.data as StudentTest[]
    const sheet = (await call({ key: 'arben', method: 'get', path: `/${test.id}` })).body.data as TestSheet

    expect(mine[0]).toMatchObject({ attempt: { status: 'SUBMITTED' }, result: null })
    expect(sheet.rows.map((row) => [row.student.first_name, row.attempt?.status ?? null, row.attempt?.awarded_points ?? null, row.attempt?.unmarked_count ?? null])).toEqual([
      ['Alba', 'SUBMITTED', 5, 1],
      ['Dren', null, null, null],
    ])
  })
})

describe('changing an online test’s window', () => {
  const editWindow = async ({ test, overrides }: { test: Test; overrides: object }) =>
    call({ key: 'arben', method: 'put', path: `/${test.id}`, body: { title: test.title, description: '', format: 'ONLINE', held_at: test.held_at, closes_at: test.closes_at, time_limit_minutes: test.time_limit_minutes, ...overrides } })

  it('once students have started, only lets the test close later or get more time', async () => {
    const { test } = await setReadyTest({ time_limit_minutes: 30 })
    await start('alba', test.id)

    const shorter = await editWindow({ test, overrides: { time_limit_minutes: 20 } })
    const earlier = await editWindow({ test, overrides: { closes_at: isoFromNow(0.5) } })
    const longer = await editWindow({ test, overrides: { time_limit_minutes: 45, closes_at: isoFromNow(2) } })

    expect(shorter.status).toBe(409)
    expect(earlier.status).toBe(409)
    expect(longer.status).toBe(200)
  })

  it('keeps the times once released, and keeps an attempt that ran out ended', async () => {
    const { test, questions } = await setReadyTest({ time_limit_minutes: 10 })
    await start('dren', test.id)
    await answer({ key: 'dren', testId: test.id, questionId: questions[0].id, selected: [optionId({ questions, index: 0, label: '3' })] })
    await prisma.testAttempt.updateMany({ where: { student_id: studentIds.dren }, data: { started_at: new Date(Date.now() - 11 * 60_000) } })
    await closeTest(test.id)
    await call({ key: 'arben', method: 'post', path: `/${test.id}/release` })
    const released = (await call({ key: 'arben', method: 'get', path: `/${test.id}` })).body.data as TestSheet

    const reopened = await editWindow({ test: released, overrides: { closes_at: isoFromNow(5), time_limit_minutes: null } })
    const retry = await answer({ key: 'dren', testId: test.id, questionId: questions[0].id, selected: [optionId({ questions, index: 0, label: '4' })] })

    expect(reopened.status).toBe(409)
    expect(retry.status).toBe(409)
    expect((await prisma.testAttempt.findFirstOrThrow({ where: { student_id: studentIds.dren } })).submitted_at).not.toBeNull()
  })
})

describe('marking and releasing', () => {
  it('marks written answers of a submitted attempt, within the question’s points', async () => {
    const { test, questions } = await setReadyTest()
    await albaTakesTest({ testId: test.id, questions })
    const marksPath = `/${test.id}/attempts/${studentIds.alba}/marks`

    const onChoice = await call({ key: 'arben', method: 'put', path: marksPath, body: { marks: [{ question_id: questions[0].id, awarded_points: 1, feedback: '' }] } })
    const overMax = await call({ key: 'arben', method: 'put', path: marksPath, body: { marks: [{ question_id: questions[2].id, awarded_points: 6, feedback: '' }] } })
    const marked = await call({ key: 'arben', method: 'put', path: marksPath, body: { marks: [{ question_id: questions[2].id, awarded_points: 4, feedback: 'Good, but say why 2.' }] } })

    expect(onChoice.status).toBe(400)
    expect(overMax.status).toBe(400)
    expect(marked.status).toBe(200)
    expect((marked.body.data as TestAttemptReview).attempt).toMatchObject({ awarded_points: 9, unmarked_count: 0 })
  })

  it('refuses marking while the student is still taking the test', async () => {
    const { test, questions } = await setReadyTest()
    await start('alba', test.id)

    const response = await call({ key: 'arben', method: 'put', path: `/${test.id}/attempts/${studentIds.alba}/marks`, body: { marks: [{ question_id: questions[2].id, awarded_points: 1, feedback: '' }] } })

    expect(response.status).toBe(409)
  })

  it('releases once closed and fully marked: points for those who took it, absent for those who didn’t', async () => {
    const { test, questions } = await setReadyTest()
    await albaTakesTest({ testId: test.id, questions })

    const beforeClose = await call({ key: 'arben', method: 'post', path: `/${test.id}/release` })
    await closeTest(test.id)
    const unmarked = await call({ key: 'arben', method: 'post', path: `/${test.id}/release` })
    await call({ key: 'arben', method: 'put', path: `/${test.id}/attempts/${studentIds.alba}/marks`, body: { marks: [{ question_id: questions[2].id, awarded_points: 5, feedback: 'Spot on.' }] } })
    const released = await call({ key: 'arben', method: 'post', path: `/${test.id}/release` })
    const again = await call({ key: 'arben', method: 'post', path: `/${test.id}/release` })

    expect(beforeClose.body.error).toBe('Release the results once the test has closed.')
    expect(unmarked.body.error).toBe('Mark the 1 written answer still waiting before releasing.')
    expect(released.status).toBe(200)
    expect((released.body.data as TestSheet).rows.map((row) => [row.student.first_name, row.result?.points ?? null, row.result?.is_absent ?? null])).toEqual([
      ['Alba', 10, false],
      ['Dren', null, true],
    ])
    expect(again.status).toBe(409)
    expect(await prisma.notification.count({ where: { type: 'TEST_RESULT' } })).toBeGreaterThan(0)
  })

  it('shows the student their marks and the correct options once released, and a later mark changes their result', async () => {
    const { test, questions } = await setReadyTest()
    await albaTakesTest({ testId: test.id, questions })
    await closeTest(test.id)
    const marksPath = `/${test.id}/attempts/${studentIds.alba}/marks`
    await call({ key: 'arben', method: 'put', path: marksPath, body: { marks: [{ question_id: questions[2].id, awarded_points: 3, feedback: 'Partly.' }] } })
    await call({ key: 'arben', method: 'post', path: `/${test.id}/release` })

    await call({ key: 'arben', method: 'put', path: marksPath, body: { marks: [{ question_id: questions[2].id, awarded_points: 4, feedback: 'On second read, better.' }] } })
    const view = (await call({ key: 'alba', method: 'get', path: `/${test.id}/attempt` })).body.data as StudentTestView
    const mine = (await call({ key: 'alba', method: 'get', path: '/mine' })).body.data as StudentTest[]

    expect(view.result?.points).toBe(9)
    expect(view.attempt?.questions[0].correct_option_ids).toEqual([optionId({ questions, index: 0, label: '4' })])
    expect(view.attempt?.answers.find((item) => item.question_id === questions[2].id)).toMatchObject({ awarded_points: 4, feedback: 'On second read, better.' })
    expect(mine[0].result?.points).toBe(9)
  })

  it('keeps one student’s attempt from other groups’ lecturers and from students', async () => {
    const { test, questions } = await setReadyTest()
    await albaTakesTest({ testId: test.id, questions })
    const reviewPath = `/${test.id}/attempts/${studentIds.alba}`

    expect((await call({ key: 'arben', method: 'get', path: reviewPath })).status).toBe(200)
    expect((await call({ key: 'teuta', method: 'get', path: reviewPath })).status).toBe(404)
    expect((await call({ key: 'dren', method: 'get', path: reviewPath })).status).toBe(403)
    expect((await call({ key: 'arben', method: 'get', path: `/${test.id}/attempts/${studentIds.dren}` })).status).toBe(404)
  })
})
