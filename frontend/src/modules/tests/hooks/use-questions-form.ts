import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { TestQuestion } from '@shigjetademy/shared/tests'
import { questionsFormSchema, toQuestionsFormValues } from '../utils/questions-form'
import type { QuestionsFormValues } from '../utils/questions-form'

export function useQuestionsForm(questions: TestQuestion[]) {
  return useForm<QuestionsFormValues>({ resolver: zodResolver(questionsFormSchema), defaultValues: toQuestionsFormValues(questions) })
}
