// Writes an iCalendar (RFC 5545) file from plain events. Pure: no database, no clock.
// Times go out in UTC, worked out from the school's wall-clock times and time zone, so no VTIMEZONE block is needed.

/** One lesson as a calendar event; day is 'YYYY-MM-DD' and times 'HH:MM' on the school's wall clock */
export type CalendarEvent = {
  uid: string
  day: string
  startTime: string
  endTime: string
  summary: string
  location: string | null
  description: string | null
}

type BuildCalendarParams = {
  name: string
  timeZone: string
  events: CalendarEvent[]
  /** When the file is written, for DTSTAMP */
  now: Date
}

/** How often calendar apps that honour it should check again */
const REFRESH_INTERVAL = 'PT6H'

/** RFC 5545 caps a line at 75 octets; longer ones continue on the next line after a space */
const MAX_LINE_OCTETS = 75

const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

const foldLine = (line: string) => {
  const parts: string[] = []
  let current = ''
  for (const char of line) {
    // The first line holds 75 octets, each continuation 74 after its leading space
    const limit = parts.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1
    if (Buffer.byteLength(current + char) > limit) {
      parts.push(current)
      current = char
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts.join('\r\n ')
}

/** The moment as 20261005T150000Z */
const toUtcStamp = (moment: Date) => `${moment.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`

/** Reads how far the time zone's wall clock is ahead of UTC at a moment, in milliseconds */
const createOffsetReader = (timeZone: string) => {
  const format = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
  return (moment: number) => {
    const parts = format.formatToParts(new Date(moment))
    const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value ?? 0)
    return Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second')) - moment
  }
}

type WallClockParams = {
  day: string
  clock: string
}

/** The moment a wall-clock time happens in the time zone. A second pass settles days when the clocks change. */
const createWallClockReader = (timeZone: string) => {
  const readOffset = createOffsetReader(timeZone)
  return ({ day, clock }: WallClockParams) => {
    const wall = Date.parse(`${day}T${clock}:00.000Z`)
    const firstGuess = wall - readOffset(wall)
    return new Date(wall - readOffset(firstGuess))
  }
}

/** The whole .ics file, lines ending in CRLF as the standard asks */
export const buildCalendar = ({ name, timeZone, events, now }: BuildCalendarParams) => {
  const toMoment = createWallClockReader(timeZone)
  const stamp = toUtcStamp(now)
  const eventLines = events.flatMap((event) => [
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toUtcStamp(toMoment({ day: event.day, clock: event.startTime }))}`,
    `DTEND:${toUtcStamp(toMoment({ day: event.day, clock: event.endTime }))}`,
    `SUMMARY:${escapeText(event.summary)}`,
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    ...(event.description ? [`DESCRIPTION:${escapeText(event.description)}`] : []),
    'END:VEVENT',
  ])
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shigjetademy//Timetable//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-TIMEZONE:${timeZone}`,
    `REFRESH-INTERVAL;VALUE=DURATION:${REFRESH_INTERVAL}`,
    `X-PUBLISHED-TTL:${REFRESH_INTERVAL}`,
    ...eventLines,
    'END:VCALENDAR',
  ]
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}
