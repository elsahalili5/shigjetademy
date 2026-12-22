import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

// Every dashboard polls the unread counts for the sidebar badges; a test that cares about them serves its own
const noUnreadMessages = http.get('*/api/organizations/*/inbox/unread-count', () => HttpResponse.json({ data: { unread_count: 0 } }))
const noUnreadAnnouncements = http.get('*/api/organizations/*/announcements/unread-count', () => HttpResponse.json({ data: { unread_count: 0 } }))
const noUnreadDiscussions = http.get('*/api/organizations/*/discussions/unread-count', () => HttpResponse.json({ data: { unread_count: 0 } }))
// The bell in every page header polls the member's notifications; a test that cares about them serves its own
const noNotifications = http.get('*/api/organizations/*/notifications', () => HttpResponse.json({ data: [] }))
const noUnreadNotifications = http.get('*/api/organizations/*/notifications/unread-count', () => HttpResponse.json({ data: { count: 0 } }))

// The students list loads its group filter's options; a test that filters by group serves its own
const noStudentGroups = http.get('*/api/organizations/*/students/groups', () => HttpResponse.json({ data: [] }))

// A student's dashboard and payments read whether their access is suspended for an overdue payment; a test about that serves its own
const ACTIVE_ACCESS = { status: 'ACTIVE', outstanding: [], overdue: [], overdue_since: null, suspends_on: null, suspended_at: null }
const activeStudentAccess = http.get('*/api/organizations/*/me/access', () => HttpResponse.json({ data: ACTIVE_ACCESS }))
const activeChildAccess = http.get('*/api/organizations/*/me/children/*/access', () => HttpResponse.json({ data: ACTIVE_ACCESS }))

// Each test adds the handlers it needs with server.use()
export const server = setupServer(noUnreadMessages, noUnreadAnnouncements, noUnreadDiscussions, noNotifications, noUnreadNotifications, noStudentGroups, activeStudentAccess, activeChildAccess)
