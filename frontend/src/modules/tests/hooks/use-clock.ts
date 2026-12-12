import { useSyncExternalStore } from 'react'

const subscribers = new Map<number, (onTick: () => void) => () => void>()

/** One subscribe function per tick length, so React keeps the same subscription between renders */
const subscribeEvery = (tickMs: number) => {
  const existing = subscribers.get(tickMs)
  if (existing) return existing
  const subscribe = (onTick: () => void) => {
    const id = window.setInterval(onTick, tickMs)
    return () => window.clearInterval(id)
  }
  subscribers.set(tickMs, subscribe)
  return subscribe
}

/** The current time in ms, rounded down to the tick, so the page re-renders once a tick */
export function useClock(tickMs: number) {
  return useSyncExternalStore(subscribeEvery(tickMs), () => Math.floor(Date.now() / tickMs) * tickMs)
}
