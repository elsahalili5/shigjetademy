const MAX_BADGE_COUNT = 99

/** The unread count on the bell: "7", or "99+" past 99 */
export const formatBadge = (count: number) => (count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count))
