import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { MarkTestAttemptInput, TestAttemptReview, TestSheet } from '@shigjetademy/shared/tests'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

type UseMarkAttemptParams = {
  organizationId: string
  testId: string
  studentId: string
}

type WithMarkedRowParams = {
  sheet: TestSheet
  studentId: string
  review: TestAttemptReview
}

/** The student's row with the attempt's new totals; once released, their result's points follow */
const withMarkedRow = ({ sheet, studentId, review }: WithMarkedRowParams): TestSheet => ({
  ...sheet,
  rows: sheet.rows.map((row) => {
    if (row.student.id !== studentId) return row
    const result = row.result && sheet.released_at ? { ...row.result, points: review.attempt.awarded_points } : row.result
    return { ...row, attempt: review.attempt, result }
  }),
})

/** Saves the marks for a student's written answers, and puts the new totals on the cached sheet */
export function useMarkAttempt({ organizationId, testId, studentId }: UseMarkAttemptParams) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: MarkTestAttemptInput) => testsApi.markAttempt({ organizationId, testId, studentId, input }),
    onSuccess: (review) => {
      queryClient.setQueryData(testQueryKeys.review({ organizationId, testId, studentId }), review)
      queryClient.setQueryData<TestSheet>(testQueryKeys.sheet({ organizationId, testId }), (sheet) => (sheet ? withMarkedRow({ sheet, studentId, review }) : sheet))
    },
  })
}
