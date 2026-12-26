import { describe, expect, it } from 'vitest'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { setLocale } from '#/lib/i18n'
import { translateNotification } from './translate-notification'

const ABSENCE: NotificationItem = {
  id: 'n-1',
  type: 'ABSENCE',
  title: 'Absent: Alba',
  body: 'Marked absent from English B2 · Group A on Mon 14 Dec at 09:00.',
  link: '/dashboard/attendance',
  read_at: null,
  created_at: '2026-12-14T09:10:00.000Z',
}

describe('a stored notification in the reader’s language', () => {
  it('stays in English for English readers', () => {
    expect(translateNotification(ABSENCE)).toEqual({ title: 'Absent: Alba', body: ABSENCE.body })
  })

  it('swaps the server’s wording for Albanian and keeps the names and times', () => {
    setLocale('sq')
    expect(translateNotification(ABSENCE)).toEqual({ title: 'Mungon: Alba', body: 'Shënuar si mungues në English B2 · Group A, më Mon 14 Dec në orën 09:00.' })
  })

  it('leaves an announcement’s own text alone', () => {
    setLocale('sq')
    const announcement: NotificationItem = { ...ABSENCE, type: 'ANNOUNCEMENT', title: 'New announcement: Exams', body: 'Set for Friday.' }
    expect(translateNotification(announcement)).toEqual({ title: 'Njoftim i ri: Exams', body: 'Set for Friday.' })
  })
})
