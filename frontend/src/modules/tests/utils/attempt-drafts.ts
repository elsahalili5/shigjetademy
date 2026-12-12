import type { StudentAttempt, StudentTestQuestion } from '@shigjetademy/shared/tests'

/** What the student has chosen or written for one question, saved or not */
export type AnswerDraft = {
  selected: string[]
  text: string
}

export type AnswerDrafts = Record<string, AnswerDraft>

const EMPTY_DRAFT: AnswerDraft = { selected: [], text: '' }

/** Every question's answer as last saved */
export const toAnswerDrafts = (attempt: StudentAttempt): AnswerDrafts =>
  Object.fromEntries(attempt.questions.map((question) => {
    const answer = attempt.answers.find((item) => item.question_id === question.id)
    return [question.id, answer ? { selected: answer.selected_option_ids, text: answer.text ?? '' } : EMPTY_DRAFT]
  }))

export const getDraft = ({ drafts, questionId }: { drafts: AnswerDrafts; questionId: string }) => drafts[questionId] ?? EMPTY_DRAFT

type ToggleParams = {
  question: StudentTestQuestion
  selected: string[]
  optionId: string
}

/** A single choice takes the one option; a multiple choice adds or drops it */
export const toggleOption = ({ question, selected, optionId }: ToggleParams) => {
  if (question.kind === 'SINGLE_CHOICE') return [optionId]
  return selected.includes(optionId) ? selected.filter((id) => id !== optionId) : [...selected, optionId]
}

/** Answered once an option is chosen or something is written */
export const isAnswered = (draft: AnswerDraft) => draft.selected.length > 0 || draft.text.trim().length > 0
