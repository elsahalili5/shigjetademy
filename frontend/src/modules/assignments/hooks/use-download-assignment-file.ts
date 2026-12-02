import { useMutation } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { assignmentsApi } from '../api/assignments-api'
import type { AssignmentFileTarget } from '../types'

type UseDownloadAssignmentFileParams = {
  organizationId: string
  target: AssignmentFileTarget
}

type FetchFileParams = UseDownloadAssignmentFileParams & {
  studentId: string | null
}

const fetchFile = ({ organizationId, target, studentId }: FetchFileParams) => {
  switch (target.kind) {
    case 'assignment':
      return assignmentsApi.download({ organizationId, studentId, assignmentId: target.assignmentId })
    case 'hand-in':
      return assignmentsApi.downloadHandIn({ organizationId, studentId, assignmentId: target.assignmentId, submissionId: target.submissionId })
    default: {
      const unknown: never = target
      throw new Error(`Unknown file target: ${String(unknown)}`)
    }
  }
}

/** Fetches a stored file with the member's token; the component saves it */
export function useDownloadAssignmentFile(params: UseDownloadAssignmentFileParams) {
  const studentId = useLearningChild()
  return useMutation({ mutationFn: () => fetchFile({ ...params, studentId }) })
}
