import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser, MemberRole } from '@shigjetademy/shared/auth'
import type { Test, TestGroup, TestQuestion, TestQuestionList, TestSheet } from '@shigjetademy/shared/tests'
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
    expect(section.getByLabelText('Correct')).toBeInTheDocument()
    expect(section.queryByRole('button', { name: 'Save questions' })).not.toBeInTheDocument()
  })
})

