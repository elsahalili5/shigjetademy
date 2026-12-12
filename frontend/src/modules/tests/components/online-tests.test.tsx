import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser, MemberRole } from '@shigjetademy/shared/auth'
import type { StudentAttempt, StudentTest, StudentTestView, Test, TestAttemptReview, TestGroup, TestQuestion, TestQuestionList, TestSheet } from '@shigjetademy/shared/tests'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const ORG = '*/api/organizations/org-1/tests'

const membershipWith = (role: MemberRole): AuthUser['memberships'][number] => ({
  id: 'membership-me',
  role,
  permissions: [],
  organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS },
})

const signInWithRole = (role: MemberRole) => signInAs(buildUser({ id: 'user-me', memberships: [membershipWith(role)] }))

const GROUP_A_ID = '5b1f2c4e-8f7a-4d2b-9c3e-1a2b3c4d5e21'

const GROUP_A: TestGroup = { id: GROUP_A_ID, name: 'Group A', course_name: 'Mathematics', is_archived: false, can_set: true }

const HOUR_MS = 3_600_000

const isoFromNow = (hours: number) => new Date(Date.now() + hours * HOUR_MS).toISOString()

const buildOnlineTest = (overrides: Partial<Test> = {}): Test => ({
  id: 't-1',
  group: { id: GROUP_A_ID, name: 'Group A', course_name: 'Mathematics' },
  title: 'Online quiz',
  description: null,
  format: 'ONLINE',
  held_at: isoFromNow(-1),
  closes_at: isoFromNow(1),
  time_limit_minutes: 30,
  max_points: 5,
  released_at: null,
  question_count: 2,
  author: { membership_id: 'membership-arben', first_name: 'Arben', last_name: 'Hoxha' },
  created_at: '2026-11-10T11:00:00.000Z',
  updated_at: '2026-11-10T11:00:00.000Z',
  can_edit: true,
  can_remove: true,
  ...overrides,
})

const QUESTIONS: TestQuestion[] = [
  {
    id: 'q-1',
    kind: 'SINGLE_CHOICE',
    prompt: '2 + 2?',
    points: 2,
    options: [
      { id: 'o-1', label: '3', is_correct: false },
      { id: 'o-2', label: '4', is_correct: true },
    ],
  },
  { id: 'q-2', kind: 'WRITTEN', prompt: 'Explain why.', points: 3, options: [] },
]

const sheetOf = (overrides: Partial<TestSheet> = {}): TestSheet => ({ ...buildOnlineTest(), rows: [], ...overrides })

const serveSheet = (sheet: TestSheet) => server.use(http.get(`${ORG}/${sheet.id}`, () => HttpResponse.json({ data: sheet })))

const serveQuestions = (list: TestQuestionList) => server.use(http.get(`${ORG}/t-1/questions`, () => HttpResponse.json({ data: list })))

describe('online tests: setting', () => {
  it('sets an online test with its window and time limit, and no max points', async () => {
    signInWithRole('LECTURER')
    server.use(http.get(`${ORG}/groups`, () => HttpResponse.json({ data: [GROUP_A] })))
    server.use(http.get(ORG, () => HttpResponse.json({ data: [] })))
    let sent: unknown = null
    server.use(
      http.post(ORG, async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ data: buildOnlineTest({ question_count: 0, max_points: 0 }) }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/dashboard/tests')

    await user.click(await screen.findByRole('button', { name: 'Set test' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Set test' }))
    await user.click(dialog.getByRole('radio', { name: /Online/ }))
    expect(dialog.queryByLabelText('Max points')).not.toBeInTheDocument()
    await user.type(dialog.getByLabelText('Title'), 'Online quiz')
    await user.type(dialog.getByLabelText('Opens on'), '2026-11-20')
    await user.type(dialog.getByLabelText('Opens at'), '09:00')
    await user.click(dialog.getByRole('button', { name: 'Set test' }))
    expect(await dialog.findAllByText('Choose a day.')).toHaveLength(1)
    expect(sent).toBeNull()

    await user.type(dialog.getByLabelText('Closes on'), '2026-11-20')
    await user.type(dialog.getByLabelText('Closes at'), '10:00')
    await user.type(dialog.getByLabelText(/Time limit/), '30')
    await user.click(dialog.getByRole('button', { name: 'Set test' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Set test' })).not.toBeInTheDocument())
    // 09:00 and 10:00 in Belgrade are 08:00 and 09:00 UTC in November
    expect(sent).toEqual({
      group_id: GROUP_A_ID,
      title: 'Online quiz',
      description: '',
      format: 'ONLINE',
      held_at: '2026-11-20T08:00:00.000Z',
      closes_at: '2026-11-20T09:00:00.000Z',
      time_limit_minutes: 30,
      max_points: null,
    })
  })
})

describe('online tests: questions', () => {
  it('builds the questions, checks them first, and saves the whole list', async () => {
    signInWithRole('LECTURER')
    serveSheet(sheetOf({ question_count: 0, max_points: 0 }))
    serveQuestions({ questions: [], is_locked: false })
    let sent: unknown = null
    server.use(
      http.put(`${ORG}/t-1/questions`, async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ data: { questions: QUESTIONS, is_locked: false } })
      }),
    )
    const { user } = renderRoute('/dashboard/tests/t-1')

    const section = within(await screen.findByRole('region', { name: 'Questions' }))
    await user.click(await section.findByRole('button', { name: 'Single choice' }))
    await user.click(section.getByRole('button', { name: 'Save questions' }))
    expect(await section.findByText('Write the question.')).toBeInTheDocument()
    expect(section.getByText('Mark exactly one option correct.')).toBeInTheDocument()
    expect(sent).toBeNull()

    await user.type(section.getByLabelText('Question'), '2 + 2?')
    await user.clear(section.getByLabelText('Points'))
    await user.type(section.getByLabelText('Points'), '2')
    await user.type(section.getByLabelText('Option A of question 1'), '3')
    await user.type(section.getByLabelText('Option B of question 1'), '4')
    await user.click(section.getAllByRole('checkbox', { name: 'Correct' })[1])
    await user.click(section.getByRole('button', { name: 'Written' }))
    await user.type(section.getAllByLabelText('Question')[1], 'Explain why.')
    await user.clear(section.getAllByLabelText('Points')[1])
    await user.type(section.getAllByLabelText('Points')[1], '3')
    expect(section.getByText('2 questions · 5 points in all')).toBeInTheDocument()
    await user.click(section.getByRole('button', { name: 'Save questions' }))

    expect(await section.findByText('Questions saved.')).toBeInTheDocument()
    expect(sent).toEqual({
      questions: [
        { kind: 'SINGLE_CHOICE', prompt: '2 + 2?', points: 2, options: [{ label: '3', is_correct: false }, { label: '4', is_correct: true }] },
        { kind: 'WRITTEN', prompt: 'Explain why.', points: 3, options: [] },
      ],
    })
  })

  it('shows the questions read-only with the correct options once a student has started', async () => {
    signInWithRole('LECTURER')
    serveSheet(sheetOf())
    serveQuestions({ questions: QUESTIONS, is_locked: true })
    renderRoute('/dashboard/tests/t-1')

    const section = within(await screen.findByRole('region', { name: 'Questions' }))
    expect(await section.findByText('A student has started, so the questions are locked.')).toBeInTheDocument()
    expect(section.getByText('2 + 2?')).toBeInTheDocument()
    expect(section.getByText('Correct')).toBeInTheDocument()
    expect(section.queryByRole('button', { name: 'Save questions' })).not.toBeInTheDocument()
  })
})


const studentQuestions = (isReleased: boolean): StudentAttempt['questions'] =>
  QUESTIONS.map((question) => ({
    id: question.id,
    kind: question.kind,
    prompt: question.prompt,
    points: question.points,
    options: question.options.map((option) => ({ id: option.id, label: option.label })),
    correct_option_ids: isReleased ? question.options.filter((option) => option.is_correct).map((option) => option.id) : null,
  }))

// One start and deadline for every response, as the server keeps them
const STARTED_AT = isoFromNow(-0.1)
const DEADLINE_AT = isoFromNow(0.5)

const attemptOf = (overrides: Partial<StudentAttempt> = {}): StudentAttempt => ({
  status: 'IN_PROGRESS',
  started_at: STARTED_AT,
  deadline_at: DEADLINE_AT,
  submitted_at: null,
  questions: studentQuestions(false),
  answers: [],
  ...overrides,
})

const viewOf = (overrides: Partial<StudentTestView> = {}): StudentTestView => ({ test: buildOnlineTest({ can_edit: false, can_remove: false }), attempt: null, result: null, ...overrides })

const serveView = (view: StudentTestView) => server.use(http.get(`${ORG}/t-1/attempt`, () => HttpResponse.json({ data: view })))

describe('online tests: taking', () => {
  it('shows an open online test on the student’s list with a Start link', async () => {
    signInWithRole('STUDENT')
    const listed: StudentTest = { ...buildOnlineTest({ can_edit: false, can_remove: false }), result: null, attempt: null }
    server.use(http.get(`${ORG}/mine`, () => HttpResponse.json({ data: [listed] })))
    renderRoute('/dashboard/tests')

    const upcoming = within(await screen.findByRole('region', { name: 'Upcoming' }))
    expect(upcoming.getByText('30 minutes')).toBeInTheDocument()
    expect(upcoming.getByRole('link', { name: 'Start test' })).toHaveAttribute('href', '/dashboard/tests/t-1')
  })

  it('starts the test, saves a choice right away and a written answer when moving on, then submits', async () => {
    signInWithRole('STUDENT')
    serveView(viewOf())
    const saves: unknown[] = []
    let isSubmitted = false
    server.use(
      http.post(`${ORG}/t-1/attempt`, () => HttpResponse.json({ data: viewOf({ attempt: attemptOf() }) })),
      http.put(`${ORG}/t-1/attempt/answers/:questionId`, async ({ request, params }) => {
        const body = (await request.json()) as { selected_option_ids: string[]; text: string }
        saves.push({ question: params.questionId, ...body })
        return HttpResponse.json({ data: viewOf({ attempt: attemptOf({ answers: [{ question_id: String(params.questionId), selected_option_ids: body.selected_option_ids, text: body.text, awarded_points: null, feedback: null }] }) }) })
      }),
      http.post(`${ORG}/t-1/attempt/submit`, () => {
        isSubmitted = true
        return HttpResponse.json({ data: viewOf({ attempt: attemptOf({ status: 'SUBMITTED', submitted_at: isoFromNow(0) }) }) })
      }),
    )
    const { user } = renderRoute('/dashboard/tests/t-1')

    await user.click(await screen.findByRole('button', { name: 'Start test' }))
    expect(await screen.findByText('2 + 2?')).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Time left' })).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: '4' }))
    await waitFor(() => expect(saves).toEqual([{ question: 'q-1', selected_option_ids: ['o-2'], text: '' }]))

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(await screen.findByLabelText('Your answer'), 'Because.')
    await user.click(screen.getByRole('button', { name: 'Submit test' }))
    await user.click(within(screen.getByRole('group', { name: 'Submit test' })).getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('Submitted')).toBeInTheDocument()
    expect(saves[1]).toEqual({ question: 'q-2', selected_option_ids: [], text: 'Because.' })
    expect(isSubmitted).toBe(true)
    expect(screen.getByText('Your result shows here once your lecturer releases it.', { exact: false })).toBeInTheDocument()
  })

  it('saves a written answer once the student pauses typing, without leaving the box', async () => {
    signInWithRole('STUDENT')
    serveView(viewOf({ attempt: attemptOf() }))
    const saves: unknown[] = []
    server.use(
      http.put(`${ORG}/t-1/attempt/answers/:questionId`, async ({ request, params }) => {
        const body = (await request.json()) as { selected_option_ids: string[]; text: string }
        saves.push({ question: params.questionId, text: body.text })
        return HttpResponse.json({ data: viewOf({ attempt: attemptOf() }) })
      }),
    )
    const { user } = renderRoute('/dashboard/tests/t-1')

    await user.click(await screen.findByRole('button', { name: 'Question 2' }))
    await user.type(await screen.findByLabelText('Your answer'), 'Because.')

    await waitFor(() => expect(saves).toEqual([{ question: 'q-2', text: 'Because.' }]), { timeout: 3000 })
  })

  it('says when the test has not opened yet, and offers no start', async () => {
    signInWithRole('STUDENT')
    serveView(viewOf({ test: buildOnlineTest({ held_at: isoFromNow(2), closes_at: isoFromNow(3) }) }))
    renderRoute('/dashboard/tests/t-1')

    expect(await screen.findByText(/This test opens/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start test' })).not.toBeInTheDocument()
  })

  it('shows the released result with marks and the correct options', async () => {
    signInWithRole('STUDENT')
    serveView(
      viewOf({
        test: buildOnlineTest({ released_at: isoFromNow(-0.5), closes_at: isoFromNow(-1), held_at: isoFromNow(-2) }),
        attempt: attemptOf({
          status: 'SUBMITTED',
          submitted_at: isoFromNow(-1.5),
          questions: studentQuestions(true),
          answers: [
            { question_id: 'q-1', selected_option_ids: ['o-1'], text: null, awarded_points: 0, feedback: null },
            { question_id: 'q-2', selected_option_ids: [], text: 'Because.', awarded_points: 2, feedback: 'Say more.' },
          ],
        }),
        result: { points: 2, is_absent: false, feedback: null, recorded_at: isoFromNow(-0.5) },
      }),
    )
    renderRoute('/dashboard/tests/t-1')

    expect(await screen.findByText('2 / 5 points')).toBeInTheDocument()
    const answers = within(screen.getByRole('region', { name: 'Your answers' }))
    expect(answers.getByText('0 / 2 points')).toBeInTheDocument()
    expect(answers.getByText('Correct answer')).toBeInTheDocument()
    expect(answers.getByText('Your answer · not correct')).toBeInTheDocument()
    expect(answers.getByText('Say more.')).toBeInTheDocument()
  })
})

const ALBA = { id: '7c1f2c4e-8f7a-4d2b-9c3e-1a2b3c4d5e01', first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-1' }
const DREN = { id: '7c1f2c4e-8f7a-4d2b-9c3e-1a2b3c4d5e02', first_name: 'Dren', last_name: 'Morina', student_number: 'STU-2' }

const ALBA_ATTEMPT = { status: 'SUBMITTED' as const, deadline_at: isoFromNow(-1), started_at: isoFromNow(-1.5), submitted_at: isoFromNow(-1.2), awarded_points: 2, unmarked_count: 1 }

const closedSheet = (overrides: Partial<TestSheet> = {}) =>
  sheetOf({
    held_at: isoFromNow(-3),
    closes_at: isoFromNow(-1),
    rows: [
      { student: ALBA, result: null, attempt: ALBA_ATTEMPT },
      { student: DREN, result: null, attempt: null },
    ],
    ...overrides,
  })

const albaReview = (overrides: Partial<TestAttemptReview> = {}): TestAttemptReview => ({
  test: buildOnlineTest(),
  student: ALBA,
  attempt: ALBA_ATTEMPT,
  questions: QUESTIONS,
  answers: [
    { question_id: 'q-1', selected_option_ids: ['o-2'], text: null, awarded_points: 2, feedback: null },
    { question_id: 'q-2', selected_option_ids: [], text: 'Because it is.', awarded_points: null, feedback: null },
  ],
  ...overrides,
})

describe('online tests: marking and releasing', () => {
  it('lists each student’s attempt, and marks a written answer within its points', async () => {
    signInWithRole('LECTURER')
    serveSheet(closedSheet())
    serveQuestions({ questions: QUESTIONS, is_locked: true })
    server.use(http.get(`${ORG}/t-1/attempts/${ALBA.id}`, () => HttpResponse.json({ data: albaReview() })))
    let sent: unknown = null
    server.use(
      http.put(`${ORG}/t-1/attempts/${ALBA.id}/marks`, async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({
          data: albaReview({
            attempt: { ...ALBA_ATTEMPT, awarded_points: 5, unmarked_count: 0 },
            answers: [albaReview().answers[0], { question_id: 'q-2', selected_option_ids: [], text: 'Because it is.', awarded_points: 3, feedback: 'Good.' }],
          }),
        })
      }),
    )
    const { user } = renderRoute('/dashboard/tests/t-1')

    const students = within(await screen.findByRole('region', { name: 'Students' }))
    expect(await students.findByText('1 written answer to mark before releasing.')).toBeInTheDocument()
    const rows = students.getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell')[0]?.textContent)).toEqual(['1 to mark', 'Didn’t start'])

    await user.click(students.getByRole('button', { name: 'Answers of Alba Krasniqi' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Alba Krasniqi’s answers' }))
    expect(await panel.findByText('Because it is.')).toBeInTheDocument()
    await user.type(panel.getByLabelText('Points for question 2'), '4')
    await user.click(panel.getByRole('button', { name: 'Save marks' }))
    expect(await panel.findByText('At most 3.')).toBeInTheDocument()
    expect(sent).toBeNull()

    await user.clear(panel.getByLabelText('Points for question 2'))
    await user.type(panel.getByLabelText('Points for question 2'), '3')
    await user.type(panel.getByLabelText('Note for question 2'), 'Good.')
    await user.click(panel.getByRole('button', { name: 'Save marks' }))

    expect(await panel.findByText('Marks saved.')).toBeInTheDocument()
    expect(sent).toEqual({ marks: [{ question_id: 'q-2', awarded_points: 3, feedback: 'Good.' }] })
    expect(await students.findByText('Everything is marked. Release the results when you’re ready.')).toBeInTheDocument()
  })

  it('releases the results after a confirm, and shows each student’s result', async () => {
    signInWithRole('LECTURER')
    serveSheet(closedSheet({ rows: [{ student: ALBA, result: null, attempt: { ...ALBA_ATTEMPT, awarded_points: 5, unmarked_count: 0 } }, { student: DREN, result: null, attempt: null }] }))
    serveQuestions({ questions: QUESTIONS, is_locked: true })
    const recordedAt = isoFromNow(0)
    let isReleased = false
    server.use(
      http.post(`${ORG}/t-1/release`, () => {
        isReleased = true
        return HttpResponse.json({
          data: closedSheet({
            released_at: recordedAt,
            rows: [
              { student: ALBA, result: { points: 5, is_absent: false, feedback: null, recorded_at: recordedAt }, attempt: { ...ALBA_ATTEMPT, awarded_points: 5, unmarked_count: 0 } },
              { student: DREN, result: { points: null, is_absent: true, feedback: null, recorded_at: recordedAt }, attempt: null },
            ],
          }),
        })
      }),
    )
    const { user } = renderRoute('/dashboard/tests/t-1')

    const students = within(await screen.findByRole('region', { name: 'Students' }))
    await user.click(await students.findByRole('button', { name: 'Release results' }))
    await user.click(within(students.getByRole('group', { name: 'Release results' })).getByRole('button', { name: 'Release' }))

    expect(await students.findByText(/Results released/)).toBeInTheDocument()
    expect(isReleased).toBe(true)
    expect(students.getByText('Absent')).toBeInTheDocument()
    expect(students.queryByRole('button', { name: 'Release results' })).not.toBeInTheDocument()
  })

  it('offers no release before the test closes', async () => {
    signInWithRole('LECTURER')
    serveSheet(sheetOf({ rows: [{ student: ALBA, result: null, attempt: { ...ALBA_ATTEMPT, status: 'IN_PROGRESS', submitted_at: null } }] }))
    serveQuestions({ questions: QUESTIONS, is_locked: true })
    renderRoute('/dashboard/tests/t-1')

    const students = within(await screen.findByRole('region', { name: 'Students' }))
    expect(await students.findByText('Release the results once the test closes.')).toBeInTheDocument()
    expect(within(students.getByRole('table')).getByText('Taking it now')).toBeInTheDocument()
    expect(students.queryByRole('button', { name: 'Release results' })).not.toBeInTheDocument()
  })
})
