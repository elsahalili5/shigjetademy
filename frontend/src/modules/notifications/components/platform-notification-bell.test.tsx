import { act, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { storeActiveOrganizationId } from '#/modules/auth/utils/active-organization-storage'
import { buildUser, OWNER_MEMBERSHIPS, PLATFORM_ADMIN_ROLES, signInAs, YLLKA_ADMIN_MEMBERSHIP } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { recordAllNotificationsRead, recordAllPlatformNotificationsRead, recordNotificationRead, recordPlatformNotificationRead } from '../utils/cache'
import { NOTIFICATION_POLL_INTERVAL_MS, notificationQueryKeys, platformNotificationQueryKeys } from '../utils/query-keys'

const HOUR_MS = 3_600_000

const notification = (overrides: Partial<NotificationItem> & Pick<NotificationItem, 'id' | 'title'>): NotificationItem => ({
  type: 'ANNOUNCEMENT',
  body: 'Details inside',
  link: '/dashboard/inbox',
  read_at: null,
  created_at: new Date(Date.now() - 2 * HOUR_MS).toISOString(),
  ...overrides,
})

const platformNotification = (overrides: Partial<NotificationItem> & Pick<NotificationItem, 'id' | 'title'>) =>
  notification({ type: 'ORGANIZATION_REGISTERED', link: '/dashboard/activity', ...overrides })

const SCHOOL_A = notification({ id: 's-1', title: 'Trip on Friday' })
const SCHOOL_READ = notification({ id: 's-9', title: 'Fees reminder', read_at: new Date().toISOString() })
const SCHOOL_B = notification({ id: 's-2', title: 'New assignment' })
const PLATFORM_A = platformNotification({ id: 'p-1', title: 'Oak School registered' })
const PLATFORM_B = platformNotification({ id: 'p-2', title: 'Pine School trial ends' })
const PLATFORM_READ = platformNotification({ id: 'p-3', title: 'Old news', read_at: new Date().toISOString() })

type Served = {
  notifications: NotificationItem[]
  patches: string[]
  listRequests: number
  countRequests: number
}

type ServeParams = {
  /** The path after /api, without the notifications segment */
  base: string
  initial: NotificationItem[]
}

/** Answers like the API: marking read changes what the list and the count return next */
const serve = ({ base, initial }: ServeParams) => {
  const served: Served = { notifications: initial, patches: [], listRequests: 0, countRequests: 0 }
  const markRead = (id: string) => {
    served.notifications = served.notifications.map((item) => (item.id === id ? { ...item, read_at: item.read_at ?? new Date().toISOString() } : item))
  }
  server.use(
    http.get(`*/api/${base}/notifications`, () => {
      served.listRequests += 1
      return HttpResponse.json({ data: served.notifications })
    }),
    http.get(`*/api/${base}/notifications/unread-count`, () => {
      served.countRequests += 1
      return HttpResponse.json({ data: { count: served.notifications.filter((item) => !item.read_at).length } })
    }),
    http.patch(`*/api/${base}/notifications/read-all`, () => {
      served.patches.push('read-all')
      served.notifications.forEach((item) => markRead(item.id))
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch(`*/api/${base}/notifications/:notificationId/read`, ({ params }) => {
      const id = String(params.notificationId)
      served.patches.push(id)
      markRead(id)
      return HttpResponse.json({ data: served.notifications.find((item) => item.id === id) })
    }),
  )
  return served
}

const servePlatform = (initial: NotificationItem[]) => serve({ base: 'platform', initial })
const serveSchool = (initial: NotificationItem[], organizationId = 'org-1') => serve({ base: `organizations/${organizationId}`, initial })

const serveDashboard = () =>
  server.use(
    http.get('*/api/organizations/*/overview', () =>
      HttpResponse.json({
        data: {
          counts: { members: 1, admins: 0, pending_invitations: 0 },
          pending_invitations: [],
          activity: [],
          members_by_role: { OWNER: 1, ADMIN: 0, LECTURER: 0, STUDENT: 0, GUARDIAN: 0 },
          members_per_week: [],
        },
      }),
    ),
    http.get('*/api/organizations/*/inbox/conversations', () => HttpResponse.json({ data: [] })),
    http.get('*/api/organizations', () => HttpResponse.json({ data: [] })),
    http.get('*/api/activity', () => HttpResponse.json({ data: [] })),
  )

const renderAdminOnly = () => {
  signInAs(buildUser({ memberships: [], user_roles: PLATFORM_ADMIN_ROLES }))
  serveDashboard()
  return renderRoute('/dashboard/activity')
}

const renderAdminWithSchool = (memberships = OWNER_MEMBERSHIPS) => {
  signInAs(buildUser({ memberships, user_roles: PLATFORM_ADMIN_ROLES }))
  serveDashboard()
  return renderRoute('/dashboard/overview')
}

const renderRegular = (memberships = OWNER_MEMBERSHIPS) => {
  signInAs(buildUser({ memberships }))
  serveDashboard()
  return renderRoute('/dashboard/overview')
}

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('NotificationBell for a platform admin without a school', () => {
  it('shows the platform unread count on the badge and in the button name', async () => {
    servePlatform([PLATFORM_A, PLATFORM_B, PLATFORM_READ])
    renderAdminOnly()

    const bell = await screen.findByRole('button', { name: 'Notifications, 2 unread' })
    expect(bell).toHaveTextContent('2')
  })

  it('lists the platform notifications without tabs and makes no school request', async () => {
    const schoolRequests: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/organizations/') && request.url.includes('/notifications')) schoolRequests.push(request.url)
    })
    servePlatform([PLATFORM_A, PLATFORM_READ])
    const { user } = renderAdminOnly()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))

    const list = await screen.findByRole('list', { name: 'Notification list' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(within(list).getByRole('link', { name: /Oak School registered/ })).toHaveAttribute('href', '/dashboard/activity')
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(schoolRequests).toEqual([])
    server.events.removeAllListeners()
  })

  it('marks a clicked notification read through the platform endpoint, drops the badge and navigates', async () => {
    const served = servePlatform([PLATFORM_A, PLATFORM_B])
    const { router, user } = renderAdminOnly()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }))
    await user.click(await screen.findByRole('link', { name: /Oak School registered/ }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/activity'))
    expect(served.patches).toEqual(['p-1'])
    expect(await screen.findByRole('button', { name: 'Notifications, 1 unread' })).toBeInTheDocument()
  })

  it('marks everything read with only the platform read-all', async () => {
    const served = servePlatform([PLATFORM_A, PLATFORM_B])
    const { user } = renderAdminOnly()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }))
    await user.click(await screen.findByRole('button', { name: 'Mark all read' }))

    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(served.patches).toEqual(['read-all'])
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeDisabled()
  })

  it('shows an empty state', async () => {
    servePlatform([])
    const { user } = renderAdminOnly()

    await user.click(await screen.findByRole('button', { name: /^Notifications/ }))

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument()
  })

  it('shows a skeleton while loading', async () => {
    servePlatform([PLATFORM_A])
    server.use(http.get('*/api/platform/notifications', async () => new Promise<never>(() => undefined)))
    const { user } = renderAdminOnly()

    await user.click(await screen.findByRole('button', { name: /^Notifications/ }))

    expect(await screen.findByLabelText('Loading notifications')).toBeInTheDocument()
  })

  it('shows an error with a retry that loads the list', async () => {
    const served = servePlatform([PLATFORM_A])
    let isFailing = true
    server.use(http.get('*/api/platform/notifications', () => (isFailing ? HttpResponse.json({ error: 'Boom' }, { status: 500 }) : HttpResponse.json({ data: served.notifications }))))
    const { user } = renderAdminOnly()

    await user.click(await screen.findByRole('button', { name: /^Notifications/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the notifications.')
    isFailing = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('link', { name: /Oak School registered/ })).toBeInTheDocument()
  })

  it('polls the platform unread count every minute', async () => {
    const served = servePlatform([PLATFORM_A])
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    renderAdminOnly()
    await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    const requestsBefore = served.countRequests

    served.notifications = [PLATFORM_A, PLATFORM_B]
    await vi.advanceTimersByTimeAsync(NOTIFICATION_POLL_INTERVAL_MS)

    expect(await screen.findByRole('button', { name: 'Notifications, 2 unread' })).toBeInTheDocument()
    expect(served.countRequests).toBeGreaterThan(requestsBefore)
  })
})

describe('NotificationBell for a platform admin with a school', () => {
  it('shows one combined badge and a tab per category with its own count', async () => {
    serveSchool([SCHOOL_A, SCHOOL_B])
    servePlatform([PLATFORM_A, PLATFORM_READ])
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 3 unread' }))

    expect(screen.getByRole('tablist')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'School, 2 unread' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Platform, 1 unread' })).toHaveAttribute('aria-selected', 'false')
    expect(await screen.findByRole('link', { name: /Trip on Friday/ })).toBeInTheDocument()
  })

  it('caps the combined badge at 99+', async () => {
    server.use(
      http.get('*/api/organizations/org-1/notifications/unread-count', () => HttpResponse.json({ data: { count: 70 } })),
      http.get('*/api/platform/notifications/unread-count', () => HttpResponse.json({ data: { count: 40 } })),
    )
    renderAdminWithSchool()

    const bell = await screen.findByRole('button', { name: 'Notifications, 110 unread' })
    expect(bell).toHaveTextContent('99+')
  })

  it('opens on the category with unread items, school first otherwise', async () => {
    serveSchool([SCHOOL_READ])
    servePlatform([PLATFORM_A])
    const first = renderAdminWithSchool()

    await first.user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))
    expect(screen.getByRole('tab', { name: 'Platform, 1 unread' })).toHaveAttribute('aria-selected', 'true')
  })

  it('opens on School when nothing is unread', async () => {
    serveSchool([SCHOOL_READ])
    servePlatform([PLATFORM_READ])
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: /^Notifications/ }))
    expect(screen.getByRole('tab', { name: 'School' })).toHaveAttribute('aria-selected', 'true')
  })

  it('shows each tab its own list and switches by click and arrow keys without refetching', async () => {
    const school = serveSchool([SCHOOL_A])
    const platform = servePlatform([PLATFORM_A])
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }))
    await screen.findByRole('link', { name: /Trip on Friday/ })
    await user.click(screen.getByRole('tab', { name: 'Platform, 1 unread' }))

    expect(screen.getByRole('tabpanel', { name: 'Platform, 1 unread' })).toBeVisible()
    expect(await screen.findByRole('link', { name: /Oak School registered/ })).toBeVisible()
    expect(screen.queryByRole('link', { name: /Trip on Friday/ })).not.toBeInTheDocument()

    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'School, 1 unread' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'School, 1 unread' })).toHaveFocus()
    expect(screen.getByRole('link', { name: /Trip on Friday/ })).toBeVisible()
    expect(school.listRequests).toBe(1)
    expect(platform.listRequests).toBe(1)
  })

  it('marking a platform notification read changes only the platform count', async () => {
    const school = serveSchool([SCHOOL_A, SCHOOL_B])
    // Its link is the page already open, so the bell stays mounted and no refetch races the update
    const platform = servePlatform([{ ...PLATFORM_A, link: '/dashboard/overview' }, PLATFORM_B])
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 4 unread' }))
    await user.click(screen.getByRole('tab', { name: 'Platform, 2 unread' }))
    await user.click(await screen.findByRole('link', { name: /Oak School registered/ }))

    expect(await screen.findByRole('button', { name: 'Notifications, 3 unread' })).toBeInTheDocument()
    expect(platform.patches).toEqual(['p-1'])
    expect(school.patches).toEqual([])
  })

  it('"Mark all read" on School leaves the platform category unread', async () => {
    const school = serveSchool([SCHOOL_A, SCHOOL_B])
    const platform = servePlatform([PLATFORM_A])
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 3 unread' }))
    await user.click(await screen.findByRole('button', { name: 'Mark all read' }))

    expect(await screen.findByRole('button', { name: 'Notifications, 1 unread' })).toBeInTheDocument()
    expect(school.patches).toEqual(['read-all'])
    expect(platform.patches).toEqual([])
    expect(screen.getByRole('tab', { name: 'Platform, 1 unread' })).toBeInTheDocument()
  })

  it('keeps the categories independent when one fails, and retries only that one', async () => {
    const school = serveSchool([SCHOOL_A])
    const platform = servePlatform([PLATFORM_A])
    let isFailing = true
    server.use(http.get('*/api/organizations/org-1/notifications', () => (isFailing ? HttpResponse.json({ error: 'Boom' }, { status: 500 }) : HttpResponse.json({ data: school.notifications }))))
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: /^Notifications/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the notifications.')
    await user.click(screen.getByRole('tab', { name: /^Platform/ }))
    expect(await screen.findByRole('link', { name: /Oak School registered/ })).toBeVisible()
    await user.click(screen.getByRole('tab', { name: /^School/ }))
    const platformRequests = platform.listRequests
    isFailing = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('link', { name: /Trip on Friday/ })).toBeVisible()
    expect(platform.listRequests).toBe(platformRequests)
  })

  it('shows an empty state in one tab while the other has items', async () => {
    serveSchool([])
    servePlatform([PLATFORM_A])
    const { user } = renderAdminWithSchool()

    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))

    expect(await screen.findByRole('link', { name: /Oak School registered/ })).toBeVisible()
    await user.click(screen.getByRole('tab', { name: 'School' }))
    expect(await screen.findByText('No notifications yet')).toBeVisible()
  })

  it('follows the active school and leaves the platform tab alone', async () => {
    serveSchool([SCHOOL_A], 'org-1')
    serveSchool([notification({ id: 'y-1', title: 'Kindergarten picnic' }), notification({ id: 'y-2', title: 'Nap schedule' })], 'org-2')
    servePlatform([PLATFORM_A])
    const { user } = renderAdminWithSchool([...OWNER_MEMBERSHIPS, YLLKA_ADMIN_MEMBERSHIP])

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }))
    expect(await screen.findByRole('link', { name: /Trip on Friday/ })).toBeVisible()

    act(() => storeActiveOrganizationId('org-2'))

    // The page changes with the school, which closes the list
    await user.click(await screen.findByRole('button', { name: 'Notifications, 3 unread' }))
    expect(await screen.findByRole('tab', { name: 'School, 2 unread' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Kindergarten picnic/ })).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Platform, 1 unread' })).toBeInTheDocument()
  })

  it('polls both counts independently', async () => {
    const school = serveSchool([SCHOOL_A])
    const platform = servePlatform([PLATFORM_A])
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    renderAdminWithSchool()
    await screen.findByRole('button', { name: 'Notifications, 2 unread' })
    const before = { school: school.countRequests, platform: platform.countRequests }

    platform.notifications = [PLATFORM_A, PLATFORM_B]
    await vi.advanceTimersByTimeAsync(NOTIFICATION_POLL_INTERVAL_MS)

    expect(await screen.findByRole('button', { name: 'Notifications, 3 unread' })).toBeInTheDocument()
    expect(school.countRequests).toBeGreaterThan(before.school)
    expect(platform.countRequests).toBeGreaterThan(before.platform)
  })
})

describe('NotificationBell for a school user', () => {
  it.each([
    ['student', 'STUDENT' as const],
    ['lecturer', 'LECTURER' as const],
    ['owner', 'OWNER' as const],
  ])('shows no tabs and asks for nothing from the platform as a %s', async (_label, role) => {
    const platformRequests: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/api/platform/notifications')) platformRequests.push(request.url)
    })
    serveSchool([SCHOOL_A])
    const { user } = renderRegular(OWNER_MEMBERSHIPS.map((membership) => ({ ...membership, role })))

    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))

    expect(await screen.findByRole('link', { name: /Trip on Friday/ })).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(platformRequests).toEqual([])
    server.events.removeAllListeners()
  })
})

describe('notification cache helpers', () => {
  const buildClient = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(notificationQueryKeys.list('org-1'), [SCHOOL_A])
    queryClient.setQueryData(notificationQueryKeys.unreadCount('org-1'), { count: 1 })
    queryClient.setQueryData(platformNotificationQueryKeys.list, [PLATFORM_A])
    queryClient.setQueryData(platformNotificationQueryKeys.unreadCount, { count: 1 })
    return queryClient
  }

  const readOf = (queryClient: QueryClient) => ({
    schoolList: queryClient.getQueryData<NotificationItem[]>(notificationQueryKeys.list('org-1')),
    schoolCount: queryClient.getQueryData(notificationQueryKeys.unreadCount('org-1')),
    platformList: queryClient.getQueryData<NotificationItem[]>(platformNotificationQueryKeys.list),
    platformCount: queryClient.getQueryData(platformNotificationQueryKeys.unreadCount),
  })

  it('marking a platform notification read leaves the school cache alone', () => {
    const queryClient = buildClient()
    recordPlatformNotificationRead({ queryClient, notification: { ...PLATFORM_A, read_at: '2026-11-29T10:00:00.000Z' }, wasUnread: true })

    const cache = readOf(queryClient)
    expect(cache.platformList?.[0].read_at).toBe('2026-11-29T10:00:00.000Z')
    expect(cache.platformCount).toEqual({ count: 0 })
    expect(cache.schoolList).toEqual([SCHOOL_A])
    expect(cache.schoolCount).toEqual({ count: 1 })
  })

  it('marking a school notification read leaves the platform cache alone', () => {
    const queryClient = buildClient()
    recordNotificationRead({ queryClient, organizationId: 'org-1', notification: { ...SCHOOL_A, read_at: '2026-11-29T10:00:00.000Z' }, wasUnread: true })

    const cache = readOf(queryClient)
    expect(cache.schoolCount).toEqual({ count: 0 })
    expect(cache.platformList).toEqual([PLATFORM_A])
    expect(cache.platformCount).toEqual({ count: 1 })
  })

  it('marking all read touches only its own category', () => {
    const queryClient = buildClient()
    recordAllPlatformNotificationsRead({ queryClient })
    expect(readOf(queryClient).platformCount).toEqual({ count: 0 })
    expect(readOf(queryClient).schoolCount).toEqual({ count: 1 })

    const other = buildClient()
    recordAllNotificationsRead({ queryClient: other, organizationId: 'org-1' })
    expect(readOf(other).schoolCount).toEqual({ count: 0 })
    expect(readOf(other).platformCount).toEqual({ count: 1 })
  })
})

