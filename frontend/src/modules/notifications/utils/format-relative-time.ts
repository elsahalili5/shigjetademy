import { getIntlLocale } from '#/lib/i18n'
const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600
const SECONDS_PER_DAY = 86_400
const MS_PER_SECOND = 1000

const relativeFormatter = () => new Intl.RelativeTimeFormat(getIntlLocale(), { numeric: 'auto' })

type FormatRelativeTimeParams = {
  iso: string
  now: number
}

/** How long ago an ISO time was, in the user's locale: "5 minutes ago", "yesterday" */
export const formatRelativeTime = ({ iso, now }: FormatRelativeTimeParams) => {
  const seconds = Math.min(Math.round((new Date(iso).getTime() - now) / MS_PER_SECOND), 0)
  const age = Math.abs(seconds)
  if (age < SECONDS_PER_MINUTE) return relativeFormatter().format(0, 'second')
  if (age < SECONDS_PER_HOUR) return relativeFormatter().format(-Math.floor(age / SECONDS_PER_MINUTE), 'minute')
  if (age < SECONDS_PER_DAY) return relativeFormatter().format(-Math.floor(age / SECONDS_PER_HOUR), 'hour')
  return relativeFormatter().format(-Math.floor(age / SECONDS_PER_DAY), 'day')
}
