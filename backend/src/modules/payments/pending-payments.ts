/** A checkout link stays good for a day; a pending attempt older than this has expired */
export const PENDING_PAYMENT_HOURS = 23

const MS_PER_HOUR = 3_600_000

/** Pending attempts newer than this still might be paid */
export const getPendingSince = () => new Date(Date.now() - PENDING_PAYMENT_HOURS * MS_PER_HOUR)
