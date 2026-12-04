import type { RecordsRange } from '@shigjetademy/shared/financial-records'

export const RANGE_PRESETS = ['this-month', 'last-month', 'this-year', 'last-year'] as const

export type RangePreset = (typeof RANGE_PRESETS)[number]

export const RANGE_PRESET_LABELS = {
  'this-month': 'This month',
  'last-month': 'Last month',
  'this-year': 'This year',
  'last-year': 'Last year',
} as const satisfies Record<RangePreset, string>

const pad = (value: number) => String(value).padStart(2, '0')

const toDay = ({ year, month, day }: { year: number; month: number; day: number }) => `${year}-${pad(month)}-${pad(day)}`

/** The last day of a month; month is 1 to 12 */
const lastDayOf = ({ year, month }: { year: number; month: number }) => new Date(Date.UTC(year, month, 0)).getUTCDate()

type GetPresetRangeParams = {
  preset: RangePreset
  /** The calendar day the range is counted from, like 2026-12-04 */
  today: string
}

/** The first and last day of a named period around today */
export const getPresetRange = ({ preset, today }: GetPresetRangeParams): RecordsRange => {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  switch (preset) {
    case 'this-month':
      return { from: toDay({ year, month, day: 1 }), to: toDay({ year, month, day: lastDayOf({ year, month }) }) }
    case 'last-month': {
      const previous = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 }
      return { from: toDay({ ...previous, day: 1 }), to: toDay({ ...previous, day: lastDayOf(previous) }) }
    }
    case 'this-year':
      return { from: toDay({ year, month: 1, day: 1 }), to: toDay({ year, month: 12, day: 31 }) }
    case 'last-year':
      return { from: toDay({ year: year - 1, month: 1, day: 1 }), to: toDay({ year: year - 1, month: 12, day: 31 }) }
    default: {
      const unhandled: never = preset
      return unhandled
    }
  }
}
