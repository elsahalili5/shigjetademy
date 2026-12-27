import type { DateFormat } from '@shigjetademy/shared/organization-settings'
import { createDateFormat, getLocale } from '#/lib/i18n'
import type { DateFormatter } from '#/lib/i18n'

const FORMAT_OPTIONS = {
  date: { day: 'numeric', month: 'short', year: 'numeric' },
  dateTime: { dateStyle: 'medium', timeStyle: 'short' },
  time: { timeStyle: 'short' },
  // Calendar days are read and shown in UTC, so they never shift a day
  day: { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
  lessonDay: { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>

const formatters = new Map<string, DateFormatter>()

/** One formatter per kind and language, made on first use */
const formatterFor = (kind: keyof typeof FORMAT_OPTIONS) => {
  const key = `${getLocale()}:${kind}`
  const cached = formatters.get(key)
  if (cached) return cached
  const formatter = createDateFormat(FORMAT_OPTIONS[kind])
  formatters.set(key, formatter)
  return formatter
}

const toUtcDate = (day: string) => new Date(`${day}T00:00:00.000Z`)

/** "31 Oct 2026" in the user's locale */
export const formatDate = (iso: string) => formatterFor('date').format(new Date(iso))

/** "31 Oct 2026, 09:00" in the user's locale */
export const formatDateTime = (iso: string) => formatterFor('dateTime').format(new Date(iso))

/** "09:15" in the user's locale */
export const formatTime = (iso: string) => formatterFor('time').format(new Date(iso))

/** A calendar day like "2026-09-01" as "1 Sep 2026" in the user's locale */
export const formatDay = (day: string) => formatterFor('day').format(toUtcDate(day))

type WriteInOrderParams = {
  formatter: DateFormatter
  date: Date
  order: DateFormat
}

/** The date's parts, named in the user's locale, in the organization's order: "31 Oct 2026" or "Oct 31, 2026" */
const writeInOrder = ({ formatter, date, order }: WriteInOrderParams) => {
  const parts = formatter.formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ''
  switch (order) {
    case 'DAY_MONTH_YEAR':
      return `${part('day')} ${part('month')} ${part('year')}`
    case 'MONTH_DAY_YEAR':
      return `${part('month')} ${part('day')}, ${part('year')}`
    default: {
      const unknown: never = order
      throw new Error(`Unknown date format: ${String(unknown)}`)
    }
  }
}

type FormatOrganizationDateParams = {
  iso: string
  dateFormat: DateFormat
}

/** The date in the order the organization writes dates: "31 Oct 2026" or "Oct 31, 2026" */
export const formatOrganizationDate = ({ iso, dateFormat }: FormatOrganizationDateParams) =>
  writeInOrder({ formatter: formatterFor('date'), date: new Date(iso), order: dateFormat })

/** "31 Oct 2026, 09:00": the date in the organization's order, the time in the user's locale */
export const formatOrganizationDateTime = ({ iso, dateFormat }: FormatOrganizationDateParams) =>
  `${formatOrganizationDate({ iso, dateFormat })}, ${formatterFor('time').format(new Date(iso))}`

type FormatOrganizationDayParams = {
  day: string
  dateFormat: DateFormat
}

/** A calendar day like "2026-09-01" in the organization's order, the same day wherever the user is */
export const formatOrganizationDay = ({ day, dateFormat }: FormatOrganizationDayParams) =>
  writeInOrder({ formatter: formatterFor('day'), date: toUtcDate(day), order: dateFormat })

/** A lesson's calendar day with its weekday and without the year, like "Mon 9 Nov" in the user's locale */
export const formatLessonDay = (day: string) => formatterFor('lessonDay').format(toUtcDate(day))

/** A lesson's calendar day with its weekday and without the year, in the organization's order: "Mon 9 Nov" or "Mon, Nov 9" */
export const formatOrganizationLessonDay = ({ day, dateFormat }: FormatOrganizationDayParams) => {
  const parts = formatterFor('lessonDay').formatToParts(toUtcDate(day))
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ''
  switch (dateFormat) {
    case 'DAY_MONTH_YEAR':
      return `${part('weekday')} ${part('day')} ${part('month')}`
    case 'MONTH_DAY_YEAR':
      return `${part('weekday')}, ${part('month')} ${part('day')}`
    default: {
      const unknown: never = dateFormat
      throw new Error(`Unknown date format: ${String(unknown)}`)
    }
  }
}
