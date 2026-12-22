/** A member's private calendar link, or null before they create one. The token is the whole key: anyone with the link reads the timetable. */
export type CalendarFeedLink = {
  token: string | null
}
