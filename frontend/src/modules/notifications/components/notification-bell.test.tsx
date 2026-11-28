import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { OrganizationOverview } from '@shigjetademy/shared/organization'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { buildUser, OWNER_MEMBERSHIPS, PLATFORM_ADMIN_ROLES, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { NOTIFICATION_POLL_INTERVAL_MS } from '../utils/query-keys'

const EMPTY_OVERVIEW: OrganizationOverview = {
  counts: { members: 1, admins: 0, pending_invitations: 0 },
  pending_invitations: [],
  activity: [],
  members_by_role: { OWNER: 1, ADMIN: 0, LECTURER: 0, STUDENT: 0, GUARDIAN: 0 },
  members_per_week: [],
}

const HOUR_MS = 3_600_000

const notification = (overrides: Partial<NotificationItem> & Pick<NotificationItem, 'id' | 'title'>): NotificationItem => ({
  type: 'ANNOUNCEMENT',
  body: 'Read it in the announcements',
  link: '/dashboard/inbox',
  read_at: null,
  created_at: new Date(Date.now() - 2 * HOUR_MS).toISOString(),
  ...overrides,
})

const UNREAD = notification({ id: 'n-1', title: 'Trip on Friday', body: 'Bring a packed lunch' })
const READ = notification({ id: 'n-2', title: 'Fees reminder', read_at: new Date().toISOString() })

type Served = {
  notifications: NotificationItem[]
  patches: string[]
  countRequests: number
}

/** Answers like the API: marking read changes what the list and the count return next */
const serveNotifications = (initial: NotificationItem[]) => {
  const served: Served = { notifications: initial, patches: [], countRequests: 0 }
  server.use(
    http.get('*/api/organizations/org-1/overview', () => HttpResponse.json({ data: EMPTY_OVERVIEW })),
    http.get('*/api/organizations/org-1/inbox/conversations', () => HttpResponse.json({ data: [] })),
    http.get('*/api/organizations/org-1/notifications', () => HttpResponse.json({ data: served.notifications })),
    http.get('*/api/organizations/org-1/notifications/unread-count', () => {
      served.countRequests += 1
      return HttpResponse.json({ data: { count: served.notifications.filter((item) => !item.read_at).length } })
    }),
    http.patch('*/api/organizations/org-1/notifications/read-all', () => {
      served.patches.push('read-all')
      served.notifications = served.notifications.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() }))
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('*/api/organizations/org-1/notifications/:notificationId/read', ({ params }) => {
      served.patches.push(String(params.notificationId))
      served.notifications = served.notifications.map((item) => (item.id === params.notificationId ? { ...item, read_at: item.read_at ?? new Date().toISOString() } : item))
      return HttpResponse.json({ data: served.notifications.find((item) => item.id === params.notificationId) })
    }),
  )
  return served
}

const renderBell = () => {
  signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
  return renderRoute('/dashboard/overview')
}

const findBell = () => screen.findByRole('button', { name: /^Notifications/ })

afterEach(() => vi.useRealTimers())

describe('NotificationBell', () => {
  it('shows a Notifications button with no badge when nothing is unread', async () => {
    serveNotifications([READ])
    renderBell()

    const bell = await findBell()
    await waitFor(() => expect(bell).toHaveAccessibleName('Notifications'))
    expect(bell).not.toHaveTextContent(/\d/)
  })

  it('shows the unread count on the badge and in the button name', async () => {
    serveNotifications([UNREAD, notification({ id: 'n-3', title: 'New assignment' }), READ])
    renderBell()

    const bell = await screen.findByRole('button', { name: 'Notifications, 2 unread' })
    expect(bell).toHaveTextContent('2')
  })

  it('caps the badge at 99+', async () => {
    server.use(
      http.get('*/api/organizations/org-1/notifications/unread-count', () => HttpResponse.json({ data: { count: 120 } })),
      http.get('*/api/organizations/org-1/overview', () => HttpResponse.json({ data: EMPTY_OVERVIEW })),
    )
    renderBell()

    const bell = await screen.findByRole('button', { name: 'Notifications, 120 unread' })
    expect(bell).toHaveTextContent('99+')
  })

  it('asks for nothing and stays closed-off for a user with no organization', async () => {
    signInAs(buildUser({ memberships: [], user_roles: PLATFORM_ADMIN_ROLES }))
    server.use(http.get('*/api/organizations', () => HttpResponse.json({ data: [] })), http.get('*/api/activity', () => HttpResponse.json({ data: [] })))
    renderRoute('/dashboard/activity')

    expect(await findBell()).toHaveAccessibleName('Notifications')
  })

  it('opens a list with unread notifications set apart from read ones', async () => {
    serveNotifications([UNREAD, READ])
    const { user } = renderBell()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))

    const dialog = screen.getByRole('dialog', { name: 'Notifications' })
    const items = within(within(dialog).getByRole('list', { name: 'Notification list' })).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Unread: Trip on Friday')
    expect(items[0]).toHaveTextContent('Bring a packed lunch')
    expect(items[0]).toHaveTextContent('2 hours ago')
    expect(items[1]).not.toHaveTextContent('Unread')
    expect(within(items[0]).getByRole('link')).toHaveAttribute('href', '/dashboard/inbox')
  })

  it('marks a clicked notification read, drops the badge and goes to its page', async () => {
    const served = serveNotifications([UNREAD, READ])
    const { router, user } = renderBell()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))
    await user.click(await screen.findByRole('link', { name: /Trip on Friday/ }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/inbox'))
    expect(served.patches).toEqual(['n-1'])
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('goes to an already read notification without marking it again', async () => {
    const served = serveNotifications([READ])
    const { router, user } = renderBell()

    await user.click(await findBell())
    await user.click(await screen.findByRole('link', { name: /Fees reminder/ }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/inbox'))
    expect(served.patches).toEqual([])
  })

  it('marks everything read from "Mark all read", which is disabled with nothing unread', async () => {
    const served = serveNotifications([UNREAD, notification({ id: 'n-3', title: 'New assignment' })])
    const { user } = renderBell()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }))
    await user.click(await screen.findByRole('button', { name: 'Mark all read' }))

    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(served.patches).toEqual(['read-all'])
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeDisabled()
    expect(screen.queryByText('Unread: ', { exact: false })).not.toBeInTheDocument()
  })

  it('enables "Mark all read" from the unread count when the loaded notifications are all read', async () => {
    const loaded = Array.from({ length: 30 }, (_, index) => notification({ id: `read-${index}`, title: `Old news ${index}`, read_at: new Date().toISOString() }))
    server.use(
      http.get('*/api/organizations/org-1/overview', () => HttpResponse.json({ data: EMPTY_OVERVIEW })),
      http.get('*/api/organizations/org-1/inbox/conversations', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/notifications', () => HttpResponse.json({ data: loaded })),
      http.get('*/api/organizations/org-1/notifications/unread-count', () => HttpResponse.json({ data: { count: 3 } })),
    )
    const { user } = renderBell()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 3 unread' }))

    expect(await screen.findByText('Old news 0')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeEnabled()
  })

  it('shows an empty state when there are no notifications', async () => {
    serveNotifications([])
    const { user } = renderBell()

    await user.click(await findBell())

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeDisabled()
  })

  it('shows an error with a retry that loads the list', async () => {
    const served = serveNotifications([UNREAD])
    let isFailing = true
    server.use(
      http.get('*/api/organizations/org-1/notifications', () => (isFailing ? HttpResponse.json({ error: 'Boom' }, { status: 500 }) : HttpResponse.json({ data: served.notifications }))),
    )
    const { user } = renderBell()

    await user.click(await findBell())
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the notifications.')
    isFailing = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('link', { name: /Trip on Friday/ })).toBeInTheDocument()
  })

  it('closes on Escape and gives focus back to the bell', async () => {
    serveNotifications([UNREAD])
    const { user } = renderBell()

    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    await user.click(bell)
    expect(bell).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bell).toHaveFocus()
  })

  it('polls the unread count every minute', async () => {
    const served = serveNotifications([UNREAD])
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    renderBell()
    await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    const requestsBefore = served.countRequests

    served.notifications = [UNREAD, notification({ id: 'n-3', title: 'New assignment' })]
    await vi.advanceTimersByTimeAsync(NOTIFICATION_POLL_INTERVAL_MS)

    expect(await screen.findByRole('button', { name: 'Notifications, 2 unread' })).toBeInTheDocument()
    expect(served.countRequests).toBeGreaterThan(requestsBefore)
  })
})
