import { describe, expect, it } from 'vitest'
import { buildCalendar } from './calendar-ics.ts'

const NOW = new Date('2026-11-10T11:00:00.000Z')

const event = (overrides: Partial<Parameters<typeof buildCalendar>[0]['events'][number]> = {}) => ({
  uid: 'group-1-2026-11-12-1700@shigjetademy',
  day: '2026-11-12',
  startTime: '17:00',
  endTime: '18:30',
  summary: 'English B2 · Group A',
  location: 'Room 4',
  description: 'Lecturer: Arben Hoxha',
  ...overrides,
})

describe('the calendar file', () => {
  it('writes each lesson as an event in UTC, from the school’s wall clock and time zone, with CRLF line ends', () => {
    const ics = buildCalendar({ name: 'Oxford Academy timetable', timeZone: 'Europe/Belgrade', events: [event()], now: NOW })

    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('X-WR-CALNAME:Oxford Academy timetable\r\n')
    // Kosovo is UTC+1 in November
    expect(ics).toContain('DTSTART:20261112T160000Z\r\nDTEND:20261112T173000Z\r\n')
    expect(ics).toContain('SUMMARY:English B2 · Group A\r\nLOCATION:Room 4\r\nDESCRIPTION:Lecturer: Arben Hoxha\r\n')
    expect(ics).toContain('DTSTAMP:20261110T110000Z')
  })

  it('follows the clocks changing: a summer lesson is an hour earlier in UTC', () => {
    const ics = buildCalendar({ name: 'Timetable', timeZone: 'Europe/Belgrade', events: [event({ day: '2026-06-03' })], now: NOW })

    expect(ics).toContain('DTSTART:20260603T150000Z')
  })

  it('escapes commas, semicolons and new lines, leaves out empty fields and folds long lines at 75 octets', () => {
    const ics = buildCalendar({
      name: 'Timetable',
      timeZone: 'UTC',
      events: [event({ summary: 'Maths; algebra, geometry', location: null, description: `Line one\nMoved from 2026-11-11 17:00. ${'ë'.repeat(60)}` })],
      now: NOW,
    })

    expect(ics).toContain('SUMMARY:Maths\\; algebra\\, geometry\r\n')
    expect(ics).not.toContain('LOCATION')
    expect(ics).toContain('DESCRIPTION:Line one\\nMoved from')
    for (const line of ics.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75)
    expect(ics).toContain('\r\n ë')
  })
})
