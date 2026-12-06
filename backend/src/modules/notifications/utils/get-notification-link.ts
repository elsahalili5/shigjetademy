import type { MemberRole } from '@shigjetademy/shared/auth'

const ASSIGNMENTS_PAGE = '/dashboard/assignments'
const TESTS_PAGE = '/dashboard/tests'
const ANNOUNCEMENTS_PAGE = '/dashboard/announcements'
const INBOX_PAGE = '/dashboard/inbox'
const MY_CHILDREN_PAGE = '/dashboard/my-children'

type SetLinkParams = {
  role: MemberRole
  itemId: string
}

type SetItemPages = { staff: string; student: string }

const getSetLink = ({ role, itemId, pages }: SetLinkParams & { pages: SetItemPages }) => {
  switch (role) {
    case 'OWNER':
    case 'ADMIN':
    case 'LECTURER':
      return `${pages.staff}/${itemId}`
    case 'STUDENT':
      return pages.student
    case 'GUARDIAN':
      return MY_CHILDREN_PAGE
    default: {
      const unhandled: never = role
      throw new Error(`Unhandled member role: ${String(unhandled)}`)
    }
  }
}

/** Setters open the assignment's page; a student their list; a guardian their children */
export const getAssignmentSetLink = ({ role, itemId }: SetLinkParams) => getSetLink({ role, itemId, pages: { staff: ASSIGNMENTS_PAGE, student: ASSIGNMENTS_PAGE } })

/** Setters open the test's results sheet; a student their list; a guardian their children */
export const getTestSetLink = ({ role, itemId }: SetLinkParams) => getSetLink({ role, itemId, pages: { staff: TESTS_PAGE, student: TESTS_PAGE } })

type PersonalLinkParams = {
  role: MemberRole
  studentId: string
  listPage: 'ASSIGNMENTS' | 'TESTS'
}

/** A mark or result: the student reads it on their list, a guardian on their child's page */
export const getStudentItemLink = ({ role, studentId, listPage }: PersonalLinkParams) => {
  if (role === 'GUARDIAN') return `${MY_CHILDREN_PAGE}/${studentId}`
  return listPage === 'ASSIGNMENTS' ? ASSIGNMENTS_PAGE : TESTS_PAGE
}

/** An invoice: the student reads it on their home, a guardian on their child's page */
export const getInvoiceLink = ({ role, studentId }: { role: MemberRole; studentId: string }) => (role === 'GUARDIAN' ? `${MY_CHILDREN_PAGE}/${studentId}` : '/dashboard/my-school')

/** Every role reads announcements on the same page */
export const getAnnouncementLink = () => ANNOUNCEMENTS_PAGE

/** Every role has the same inbox page; the search opens the conversation */
export const getInboxLink = (conversationId: string) => `${INBOX_PAGE}?conversation=${conversationId}`
