import { useClock } from './use-clock'

const TICK_MS = 1000

/** Whole seconds until the deadline, never below 0; re-renders once a second */
export function useRemainingSeconds(deadlineIso: string) {
  const now = useClock(TICK_MS)
  return Math.max(0, Math.ceil((Date.parse(deadlineIso) - now) / TICK_MS))
}
