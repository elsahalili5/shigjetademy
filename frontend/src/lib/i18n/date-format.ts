// Dates in the reader's language. Chrome ships without Albanian date names, so where the browser can't write Albanian,
// dates are laid out the British way (day first, 24-hour clock) and the month and weekday names are swapped for Albanian ones.
import { getIntlLocale, getLocale } from './locale'

/** What the date formatters need: the same two methods Intl.DateTimeFormat has */
export type DateFormatter = Pick<Intl.DateTimeFormat, 'format' | 'formatToParts'>

const MONTHS_SQ = {
  short: ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'korr', 'gush', 'sht', 'tet', 'nën', 'dhj'],
  long: ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'],
} as const

// Sunday first, as Date.getUTCDay counts
const WEEKDAYS_SQ = {
  short: ['die', 'hën', 'mar', 'mër', 'enj', 'pre', 'sht'],
  long: ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'],
} as const

type NameStyle = keyof typeof MONTHS_SQ

const FALLBACK_LOCALE = 'en-GB'

/** The English names the fallback layout writes, mapped to their Albanian ones */
const buildNameMap = ({ kind, style }: { kind: 'month' | 'weekday'; style: NameStyle }) => {
  const english = new Intl.DateTimeFormat(FALLBACK_LOCALE, { [kind]: style, timeZone: 'UTC' })
  const count = kind === 'month' ? 12 : 7
  // 4 Jan 2026 was a Sunday, so day n of that week is weekday n
  const dateFor = (n: number) => (kind === 'month' ? new Date(Date.UTC(2026, n, 15)) : new Date(Date.UTC(2026, 0, 4 + n)))
  const albanian = kind === 'month' ? MONTHS_SQ[style] : WEEKDAYS_SQ[style]
  return new Map(Array.from({ length: count }, (_, n) => [english.format(dateFor(n)), albanian[n]]))
}

const toNameStyle = (value: string | undefined): NameStyle | null => {
  if (value === 'short' || value === 'narrow') return 'short'
  if (value === 'long') return 'long'
  return null
}

/** British layout with Albanian month and weekday names, for browsers without Albanian */
export const createAlbanianFallbackFormat = (options: Intl.DateTimeFormatOptions): DateFormatter => {
  const english = new Intl.DateTimeFormat(FALLBACK_LOCALE, options)
  const resolved = english.resolvedOptions()
  // dateStyle "medium" writes a short month; "long" and "full" write the whole name
  const monthStyle = toNameStyle(resolved.month) ?? (options.dateStyle === 'medium' ? 'short' : options.dateStyle ? 'long' : null)
  const weekdayStyle = toNameStyle(resolved.weekday) ?? (options.dateStyle === 'full' ? 'long' : null)
  const months = monthStyle ? buildNameMap({ kind: 'month', style: monthStyle }) : null
  const weekdays = weekdayStyle ? buildNameMap({ kind: 'weekday', style: weekdayStyle }) : null
  const formatToParts = (date?: Date | number) =>
    english.formatToParts(date).map((part) => {
      if (part.type === 'month' && months) return { ...part, value: months.get(part.value) ?? part.value }
      if (part.type === 'weekday' && weekdays) return { ...part, value: weekdays.get(part.value) ?? part.value }
      return part
    })
  return { format: (date) => formatToParts(date).map((part) => part.value).join(''), formatToParts }
}

const canWriteAlbanian = () => Intl.DateTimeFormat.supportedLocalesOf(['sq']).length > 0

/** A date formatter in the current language */
export const createDateFormat = (options: Intl.DateTimeFormatOptions): DateFormatter =>
  getLocale() === 'sq' && !canWriteAlbanian() ? createAlbanianFallbackFormat(options) : new Intl.DateTimeFormat(getIntlLocale(), options)
