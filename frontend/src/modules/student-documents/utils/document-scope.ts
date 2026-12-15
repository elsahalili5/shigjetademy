/** Whose documents, and through which door: staff name the student, a student reads their own, a guardian a linked child's */
export type DocumentScope = { kind: 'STAFF'; studentId: string } | { kind: 'OWN' } | { kind: 'CHILD'; studentId: string }

/** The documents path for the scope */
export const getDocumentsPath = ({ organizationId, scope }: { organizationId: string; scope: DocumentScope }) => {
  const base = `/organizations/${organizationId}`
  switch (scope.kind) {
    case 'STAFF':
      return `${base}/students/${scope.studentId}/documents`
    case 'OWN':
      return `${base}/me/documents`
    case 'CHILD':
      return `${base}/me/children/${scope.studentId}/documents`
    default: {
      const unhandled: never = scope
      return unhandled
    }
  }
}

/** A stable cache key part for the scope */
export const getScopeKey = (scope: DocumentScope) => (scope.kind === 'OWN' ? ['own'] : [scope.kind.toLowerCase(), scope.studentId])

export const documentQueryKey = ({ organizationId, scope }: { organizationId: string; scope: DocumentScope }) => ['organizations', organizationId, 'student-documents', ...getScopeKey(scope)] as const
