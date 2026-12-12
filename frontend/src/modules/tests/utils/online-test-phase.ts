import type { Test } from '@shigjetademy/shared/tests'

export type OnlineTestPhase = 'NOT_OPEN' | 'OPEN' | 'CLOSED'

/** Whether an online test has opened, and whether it has closed */
export const getOnlineTestPhase = ({ test, now }: { test: Pick<Test, 'held_at' | 'closes_at'>; now: Date }): OnlineTestPhase => {
  if (now < new Date(test.held_at)) return 'NOT_OPEN'
  if (!test.closes_at || now >= new Date(test.closes_at)) return 'CLOSED'
  return 'OPEN'
}
