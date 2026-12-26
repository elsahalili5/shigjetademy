import { localized } from '#/lib/i18n'
import type { Test } from '@shigjetademy/shared/tests'
import type { TestBadgeTone } from '../components/test-badge'
import { getOnlineTestPhase } from './online-test-phase'

type OnlineTestStatus = {
  label: string
  tone: TestBadgeTone
}

const STATUS_COPY = localized({
  en: { released: 'Results released', scheduled: 'Scheduled', open: 'Open now', closed: 'Closed' },
  sq: { released: 'Rezultatet u publikuan', scheduled: 'I planifikuar', open: 'Hapur tani', closed: 'Mbyllur' },
})

/** Where an online test stands for everyone: scheduled, open, closed, or released */
export const getOnlineTestStatus = ({ test, now }: { test: Pick<Test, 'held_at' | 'closes_at' | 'released_at'>; now: Date }): OnlineTestStatus => {
  if (test.released_at) return { label: STATUS_COPY.released, tone: 'green' }
  const phase = getOnlineTestPhase({ test, now })
  switch (phase) {
    case 'NOT_OPEN':
      return { label: STATUS_COPY.scheduled, tone: 'muted' }
    case 'OPEN':
      return { label: STATUS_COPY.open, tone: 'green' }
    case 'CLOSED':
      return { label: STATUS_COPY.closed, tone: 'kraft' }
    default: {
      const unhandled: never = phase
      return unhandled
    }
  }
}
