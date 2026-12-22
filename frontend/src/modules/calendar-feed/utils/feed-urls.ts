import { API_BASE_URL } from '#/api/config'

/** The addresses a calendar app subscribes with: the plain https one to copy, webcal for Apple Calendar and Outlook, and Google Calendar's add page */
export const getFeedUrls = ({ token, origin }: { token: string; origin: string }) => {
  const feed = new URL(`${API_BASE_URL}/calendar/${token}.ics`, origin).href
  const webcal = feed.replace(/^https?:/, 'webcal:')
  return { feed, webcal, google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}` }
}
