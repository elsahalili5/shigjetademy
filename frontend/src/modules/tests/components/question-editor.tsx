import type { FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { useFieldArray, useWatch } from 'react-hook-form'
import { TEST_QUESTION_KINDS, TEST_QUESTIONS_MAX } from '@shigjetademy/shared/tests'
import type { TestQuestion } from '@shigjetademy/shared/tests'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useQuestionsForm } from '../hooks/use-questions-form'
import type { useSaveQuestions } from '../hooks/use-save-questions'
import { QUESTION_KIND_LABELS, getEmptyQuestion, getTypedTotal, toSaveQuestionsInput } from '../utils/questions-form'
import type { QuestionsFormValues } from '../utils/questions-form'
import { QuestionFields } from './question-fields'
import { useMessages } from '#/lib/i18n'
import { questionEditorMessages } from './question-editor.messages'

interface QuestionEditorProps {
  questions: TestQuestion[]
  /** Owned by the page, so its saved line outlives this form, which starts again from each saved list */
  saveQuestions: ReturnType<typeof useSaveQuestions>
}

/** Build an online test's questions: add, reorder and remove them, then save the whole list */
export function QuestionEditor({ questions, saveQuestions }: QuestionEditorProps) {
  const m = useMessages(questionEditorMessages)
  const form = useQuestionsForm(questions)
  const list = useFieldArray({ control: form.control, name: 'questions' })
  const typedQuestions = useWatch({ control: form.control, name: 'questions' })
  const isPending = saveQuestions.isPending
  const listError = form.formState.errors.questions?.message ?? form.formState.errors.questions?.root?.message

  const handleValid = (formValues: QuestionsFormValues) => saveQuestions.mutate(toSaveQuestionsInput(formValues))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleValid)(event)

  // Editing again after a save takes the saved line away
  const handleChange = () => {
    if (saveQuestions.isSuccess) saveQuestions.reset()
  }

  return (
    <form noValidate onSubmit={handleSubmit} onChange={handleChange}>
      {list.fields.length === 0 ? <p className="px-5 py-4 text-ink-2">{m.noQuestionsYetAdd}</p> : null}
      <ol>
        {list.fields.map((field, index) => (
          <QuestionFields key={field.id} form={form} index={index} count={list.fields.length} isDisabled={isPending} onMove={(to) => list.move(index, to)} onRemove={() => list.remove(index)} />
        ))}
      </ol>
      <div className="grid gap-3 border-t border-rule px-5 py-4">
        <div className="flex flex-wrap gap-2">
          {TEST_QUESTION_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className="button button--ghost min-h-10 px-3.5 text-[0.95rem]"
              disabled={isPending || list.fields.length >= TEST_QUESTIONS_MAX}
              onClick={() => list.append(getEmptyQuestion(kind))}
            >
              <Plus size={16} aria-hidden="true" /> {QUESTION_KIND_LABELS[kind]}
            </button>
          ))}
        </div>
        <p className="text-[0.93rem] text-ink-2">
          {list.fields.length} {list.fields.length === 1 ? 'question' : 'questions'} · {getTypedTotal(typedQuestions)} points in all
        </p>
        {listError ? <FormAlert>{listError}</FormAlert> : null}
        {saveQuestions.error ? <FormAlert>{getErrorMessage(saveQuestions.error)}</FormAlert> : null}
        {saveQuestions.isSuccess ? (
          <p className="text-[0.93rem] font-[550] text-green-deep" role="status">
            {m.questionsSaved}
          </p>
        ) : null}
        <button type="submit" className="button button--primary min-h-10 w-fit px-4 text-base" disabled={isPending}>
          {isPending ? m.saving : m.saveQuestions}
        </button>
      </div>
    </form>
  )
}
