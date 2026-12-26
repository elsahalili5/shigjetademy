import { ListChecks } from 'lucide-react'
import type { Test } from '@shigjetademy/shared/tests'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useSaveQuestions } from '../hooks/use-save-questions'
import { useTestQuestions } from '../hooks/use-test-questions'
import { QuestionEditor } from './question-editor'
import { QuestionList } from './question-list'
import { useMessages } from '#/lib/i18n'
import { testQuestionsSectionMessages } from './test-questions-section.messages'

interface TestQuestionsSectionProps {
  organizationId: string
  test: Test
}

/** An online test's questions: editable until a student starts or the group is archived, then read-only */
export function TestQuestionsSection({ organizationId, test }: TestQuestionsSectionProps) {
  const m = useMessages(testQuestionsSectionMessages)
  const questions = useTestQuestions({ organizationId, testId: test.id })
  const saveQuestions = useSaveQuestions({ organizationId, testId: test.id })

  return (
    <SectionCard title={m.questions}>
      <TestQuestionsContent questions={questions} saveQuestions={saveQuestions} canEdit={test.can_edit} />
    </SectionCard>
  )
}

interface TestQuestionsContentProps {
  questions: ReturnType<typeof useTestQuestions>
  saveQuestions: ReturnType<typeof useSaveQuestions>
  canEdit: boolean
}

function TestQuestionsContent({ questions, saveQuestions, canEdit }: TestQuestionsContentProps) {
  const m = useMessages(testQuestionsSectionMessages)
  if (questions.status === 'error') return <LoadError what="questions" onRetry={() => void questions.refetch()} />
  if (!questions.data) return <SkeletonRows />
  if (questions.data.is_locked || !canEdit) {
    return (
      <>
        <p className="flex items-center gap-2 border-b border-rule px-5 py-3 text-[0.93rem] text-ink-2">
          <ListChecks size={16} aria-hidden="true" />
          {questions.data.is_locked ? m.aStudentHasStarted : m.readOnly}
        </p>
        <QuestionList questions={questions.data.questions} />
      </>
    )
  }
  // Keyed by the saved list, so a save starts the form again from what is saved
  return <QuestionEditor key={JSON.stringify(questions.data.questions.map((question) => question.id))} questions={questions.data.questions} saveQuestions={saveQuestions} />
}
