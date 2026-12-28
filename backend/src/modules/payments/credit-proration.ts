// How much of a paid billing period a student leaves unused when they move to another course. Pure, so the credit a move can carry over is the same
// whoever asks and however often: the days left after the move over the days in the period, rounded down to the cent.
import { toDate } from '@lib/calendar-day.ts'

const MS_PER_DAY = 86_400_000

/** Whole days from one calendar day to another */
const daysBetween = ({ from, to }: { from: string; to: string }) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / MS_PER_DAY)

type UnusedShareParams = {
  periodStart: string
  periodEnd: string
  /** The last day the student uses the old course: the day of the move, since they stay on its register that day */
  lastUsedDay: string
}

/** The days in the period, and how many come after the last day used; a period not started yet is unused in full, one already over not at all */
export const getUnusedDays = ({ periodStart, periodEnd, lastUsedDay }: UnusedShareParams) => {
  const totalDays = Math.max(1, daysBetween({ from: periodStart, to: periodEnd }) + 1)
  if (lastUsedDay < periodStart) return { totalDays, unusedDays: totalDays }
  return { totalDays, unusedDays: Math.min(totalDays, Math.max(0, daysBetween({ from: lastUsedDay, to: periodEnd }))) }
}

/** The part of an amount the unused days are worth, rounded down so the school never gives back more than the days left */
export const getUnusedMinor = ({ amountMinor, ...period }: UnusedShareParams & { amountMinor: number }) => {
  const { totalDays, unusedDays } = getUnusedDays(period)
  return Math.floor((amountMinor * unusedDays) / totalDays)
}
