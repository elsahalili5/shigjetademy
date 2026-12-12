import { useSyncExternalStore } from 'react'

const TICK_MS = 1000

const subscribeClock = (onTick: () => void) => {
  const id = window.setInterval(onTick, TICK_MS)
  return () => window.clearInterval(id)
}

/** Whole seconds until the deadline, never below 0; re-renders once a second */
export function useRemainingSeconds(deadlineIso: string) {
  const deadline = Date.parse(deadlineIso)
  return useSyncExternalStore(subscribeClock, () => Math.max(0, Math.ceil((deadline - Date.now()) / TICK_MS)))
}
