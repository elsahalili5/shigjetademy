import type { Test } from '@shigjetademy/shared/tests'
import type { TestBadgeTone } from '../components/test-badge'
import { getOnlineTestPhase } from './online-test-phase'

type OnlineTestStatus = {
  label: string
  tone: TestBadgeTone
}

/** Where an online test stands for everyone: scheduled, open, closed, or released */
export const getOnlineTestStatus = ({ test, now }: { test: Pick<Test, 'held_at' | 'closes_at' | 'released_at'>; now: Date }): OnlineTestStatus => {
  if (test.released_at) return { label: 'Results released', tone: 'green' }
  const phase = getOnlineTestPhase({ test, now })
  switch (phase) {
    case 'NOT_OPEN':
      return { label: 'Scheduled', tone: 'muted' }
    case 'OPEN':
      return { label: 'Open now', tone: 'green' }
    case 'CLOSED':
      return { label: 'Closed', tone: 'kraft' }
    default: {
      const unhandled: never = phase
      return unhandled
    }
  }
}
