import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { TestAttemptReview } from '@shigjetademy/shared/tests'
import { createMarksFormSchema, getWrittenMaxPoints, toMarksFormValues } from '../utils/marks-form'
import type { MarksFormValues } from '../utils/marks-form'

export function useMarksForm(review: TestAttemptReview) {
  return useForm<MarksFormValues>({ resolver: zodResolver(createMarksFormSchema(getWrittenMaxPoints(review))), defaultValues: toMarksFormValues(review) })
}
