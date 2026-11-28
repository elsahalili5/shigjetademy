type NextDailyRunParams = {
  after: Date
  hour: number
  minute: number
}

/** The first hour:minute in server local time strictly after `after`. Built from calendar fields, not +24h, so a DST change keeps the local time. */
export const getNextDailyRun = ({ after, hour, minute }: NextDailyRunParams): Date => {
  const next = new Date(after)
  next.setHours(hour, minute, 0, 0)
  if (next.getTime() <= after.getTime()) {
    next.setDate(next.getDate() + 1)
    next.setHours(hour, minute, 0, 0)
  }
  return next
}
