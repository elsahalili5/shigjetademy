import { z } from 'zod'
import { TEST_QUESTION_KINDS, TEST_QUESTIONS_MAX, testOptionInputSchema, testQuestionInputSchema } from '@shigjetademy/shared/tests'
import type { SaveTestQuestionsInput, TestQuestion, TestQuestionKind } from '@shigjetademy/shared/tests'
import { WHOLE_NUMBER } from './points'
import { localized } from '#/lib/i18n'

export const QUESTION_KIND_LABELS = localized({ en: { SINGLE_CHOICE: 'Single choice', MULTIPLE_CHOICE: 'Multiple choice', WRITTEN: 'Written' } satisfies Record<TestQuestionKind, string>, sq: { SINGLE_CHOICE: 'Një zgjedhje', MULTIPLE_CHOICE: 'Shumë zgjedhje', WRITTEN: 'Me shkrim' } })

export const QUESTION_KIND_HINTS: Record<TestQuestionKind, string> = {
  SINGLE_CHOICE: 'Mark the one correct option. Marked automatically.',
  MULTIPLE_CHOICE: 'Mark every correct option; only the exact set earns the points. Marked automatically.',
  WRITTEN: 'The student writes an answer, and you mark it.',
}

const WHOLE_POINTS_MESSAGE = 'Enter whole points, like 2.'

/** Stands in for a field already checked on its own */
const PLACEHOLDER = 'x'

const optionFormSchema = z.object({ label: z.string(), is_correct: z.boolean() })

/** Points are typed as text; once a number, the question is checked with the server's rule */
const questionFormSchema = z
  .object({
    kind: z.enum(TEST_QUESTION_KINDS),
    prompt: z.string(),
    points: z.string(),
    options: z.array(optionFormSchema),
  })
  .superRefine((question, context) => {
    const points = question.points.trim()
    if (!WHOLE_NUMBER.test(points)) context.addIssue({ code: 'custom', path: ['points'], message: WHOLE_POINTS_MESSAGE })
    const prompt = testQuestionInputSchema.shape.prompt.safeParse(question.prompt)
    if (!prompt.success) context.addIssue({ code: 'custom', path: ['prompt'], message: prompt.error.issues[0]?.message ?? 'Write the question.' })
    const options = question.kind === 'WRITTEN' ? [] : question.options
    options.forEach((option, index) => {
      const label = testOptionInputSchema.shape.label.safeParse(option.label)
      if (!label.success) context.addIssue({ code: 'custom', path: ['options', index, 'label'], message: label.error.issues[0]?.message ?? 'Write the option.' })
    })
    // The rest of the server's rule (points in range, how many options and which are correct), with the fields checked above stood in for
    const rest = testQuestionInputSchema.safeParse({
      kind: question.kind,
      prompt: PLACEHOLDER,
      points: WHOLE_NUMBER.test(points) ? Number(points) : 1,
      options: options.map((option) => ({ label: PLACEHOLDER, is_correct: option.is_correct })),
    })
    if (rest.success) return
    for (const issue of rest.error.issues) {
      const [field] = issue.path
      if ((field === 'points' || field === 'options') && issue.path.length === 1) context.addIssue({ code: 'custom', path: [field], message: issue.message })
    }
  })

export const questionsFormSchema = z.object({
  questions: z.array(questionFormSchema).min(1, 'Add at least one question.').max(TEST_QUESTIONS_MAX, `A test has at most ${TEST_QUESTIONS_MAX} questions.`),
})

export type QuestionsFormValues = z.infer<typeof questionsFormSchema>

export type QuestionFormValues = QuestionsFormValues['questions'][number]

const EMPTY_OPTION = { label: '', is_correct: false }

/** A new question of the kind; a choice question starts with two empty options */
export const getEmptyQuestion = (kind: TestQuestionKind): QuestionFormValues => ({ kind, prompt: '', points: '1', options: kind === 'WRITTEN' ? [] : [EMPTY_OPTION, EMPTY_OPTION] })

export const getEmptyOption = () => EMPTY_OPTION

export const toQuestionsFormValues = (questions: TestQuestion[]): QuestionsFormValues => ({
  questions: questions.map((question) => ({
    kind: question.kind,
    prompt: question.prompt,
    points: String(question.points),
    options: question.options.map((option) => ({ label: option.label, is_correct: option.is_correct })),
  })),
})

export const toSaveQuestionsInput = (values: QuestionsFormValues): SaveTestQuestionsInput => ({
  questions: values.questions.map((question) => ({
    kind: question.kind,
    prompt: question.prompt.trim(),
    points: Number(question.points.trim()),
    options: question.kind === 'WRITTEN' ? [] : question.options.map((option) => ({ label: option.label.trim(), is_correct: option.is_correct })),
  })),
})

/** The total a test is out of, as the questions are typed */
export const getTypedTotal = (questions: QuestionFormValues[]) => questions.reduce((sum, question) => sum + (WHOLE_NUMBER.test(question.points.trim()) ? Number(question.points.trim()) : 0), 0)
