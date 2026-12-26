import { z } from 'zod'
import { TEST_FORMATS, testDetailsSchema } from '@shigjetademy/shared/tests'
import type { CreateTestInput, Test, TestFormat, UpdateTestInput } from '@shigjetademy/shared/tests'
import { toUtcIso, toWallClock } from '#/lib/schedule-time'
import { WHOLE_NUMBER } from './points'
import { localized } from '#/lib/i18n'

const WHOLE_POINTS_MESSAGE = 'Enter whole points, like 20.'

const WHOLE_MINUTES_MESSAGE = 'Enter whole minutes, like 45.'

export const TEST_FORMAT_LABELS = localized({ en: { PAPER: 'Paper', ONLINE: 'Online' } satisfies Record<TestFormat, string>, sq: { PAPER: 'Në letër', ONLINE: 'Online' } })

export const TEST_FORMAT_HINTS: Record<TestFormat, string> = {
  PAPER: 'Held in class; you type in the results.',
  ONLINE: 'Students take it here between the times you set.',
}

type IssueParams = {
  context: z.RefinementCtx
  path: string
  message: string
}

const addIssue = ({ context, path, message }: IssueParams) => context.addIssue({ code: 'custom', path: [path], message })

/** The form's fields: days and times are the school's wall clock until they are sent as UTC moments. Online tests have a close and an optional time limit
 * instead of max points, which come from their questions. */
export const testFormSchema = z
  .object({
    format: z.enum(TEST_FORMATS),
    title: testDetailsSchema.shape.title,
    description: testDetailsSchema.shape.description,
    held_day: z.string().min(1, 'Choose a day.'),
    held_time: z.string().min(1, 'Choose a time.'),
    closes_day: z.string(),
    closes_time: z.string(),
    time_limit: z.string(),
    max_points: z.string(),
  })
  .superRefine((values, context) => {
    if (values.format === 'PAPER') {
      const points = values.max_points.trim()
      if (!WHOLE_NUMBER.test(points)) {
        addIssue({ context, path: 'max_points', message: WHOLE_POINTS_MESSAGE })
        return
      }
      const result = testDetailsSchema.shape.max_points.safeParse(Number(points))
      if (!result.success) addIssue({ context, path: 'max_points', message: result.error.issues[0]?.message ?? WHOLE_POINTS_MESSAGE })
      return
    }
    if (!values.closes_day) addIssue({ context, path: 'closes_day', message: 'Choose a day.' })
    if (!values.closes_time) addIssue({ context, path: 'closes_time', message: 'Choose a time.' })
    const limit = values.time_limit.trim()
    if (!limit) return
    if (!WHOLE_NUMBER.test(limit)) {
      addIssue({ context, path: 'time_limit', message: WHOLE_MINUTES_MESSAGE })
      return
    }
    const result = testDetailsSchema.shape.time_limit_minutes.safeParse(Number(limit))
    if (!result.success) addIssue({ context, path: 'time_limit', message: result.error.issues[0]?.message ?? WHOLE_MINUTES_MESSAGE })
  })

export type TestFormValues = z.infer<typeof testFormSchema>

export const EMPTY_TEST_FORM: TestFormValues = { format: 'PAPER', title: '', description: '', held_day: '', held_time: '', closes_day: '', closes_time: '', time_limit: '', max_points: '' }

type ToFormValuesParams = {
  test: Test
  timeZone: string
}

/** The edit form, starting from what is saved, with the test's moments on the school's clock */
export const toTestFormValues = ({ test, timeZone }: ToFormValuesParams): TestFormValues => {
  const held = toWallClock({ iso: test.held_at, timeZone })
  const closes = test.closes_at ? toWallClock({ iso: test.closes_at, timeZone }) : { day: '', time: '' }
  return {
    format: test.format,
    title: test.title,
    description: test.description ?? '',
    held_day: held.day,
    held_time: held.time,
    closes_day: closes.day,
    closes_time: closes.time,
    time_limit: test.time_limit_minutes === null ? '' : String(test.time_limit_minutes),
    max_points: test.format === 'PAPER' ? String(test.max_points) : '',
  }
}

type ToInputParams = {
  values: TestFormValues
  timeZone: string
}

export const toUpdateTestInput = ({ values, timeZone }: ToInputParams): UpdateTestInput => {
  const common = { title: values.title, description: values.description, format: values.format, held_at: toUtcIso({ day: values.held_day, time: values.held_time, timeZone }) }
  if (values.format === 'PAPER') return { ...common, closes_at: null, time_limit_minutes: null, max_points: Number(values.max_points.trim()) }
  const limit = values.time_limit.trim()
  return { ...common, closes_at: toUtcIso({ day: values.closes_day, time: values.closes_time, timeZone }), time_limit_minutes: limit ? Number(limit) : null, max_points: null }
}

export const toCreateTestInput = ({ values, timeZone, groupId }: ToInputParams & { groupId: string }): CreateTestInput => ({ group_id: groupId, ...toUpdateTestInput({ values, timeZone }) })
