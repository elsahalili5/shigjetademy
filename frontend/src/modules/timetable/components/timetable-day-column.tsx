import { DoorOpen, FileQuestion, NotebookPen, UserRound } from 'lucide-react'
import type { HandInStatus } from '@shigjetademy/shared/assignments'
import { WEEKDAY_LABELS } from '#/modules/groups/utils/schedule-label'
import type { TimetableDay, TimetableItem } from '../utils/timetable-week'
import { useMessages, localized } from '#/lib/i18n'
import { timetableDayColumnMessages } from './timetable-day-column.messages'

const HAND_IN_LABELS = localized({
  en: { NOT_HANDED_IN: 'To do', HANDED_IN: 'Handed in', LATE: 'Handed in late', MARKED: 'Marked' } satisfies Record<HandInStatus, string>,
  sq: { NOT_HANDED_IN: 'Për të bërë', HANDED_IN: 'Dorëzuar', LATE: 'Dorëzuar me vonesë', MARKED: 'Vlerësuar' },
})

const HAND_IN_CHIPS = {
  NOT_HANDED_IN: 'chip--kraft',
  HANDED_IN: 'chip--green',
  LATE: 'chip--coral',
  MARKED: 'chip--green',
} as const satisfies Record<HandInStatus, string>

interface TimetableDayColumnProps {
  day: TimetableDay
}

/** One day of the week: its date and what is on it */
export function TimetableDayColumn({ day }: TimetableDayColumnProps) {
  const m = useMessages(timetableDayColumnMessages)
  return (
    <li className={`grid min-w-0 content-start gap-2 rounded-card border p-3 ${day.isToday ? 'border-green bg-green-wash' : 'border-rule'}`} aria-current={day.isToday ? 'date' : undefined}>
      <h2 className="flex items-center justify-between gap-2 text-[1rem] font-[650]">
        <span>
          {WEEKDAY_LABELS[day.weekday]} <span className="tabular text-ink-3">{Number(day.day.slice(8))}</span>
        </span>
        {day.isToday ? <span className="chip chip--green">{m.today}</span> : null}
      </h2>
      {day.items.length === 0 ? (
        <p className="text-[0.9rem] text-ink-3">{m.nothingPlanned}</p>
      ) : (
        <ul className="grid gap-2">
          {day.items.map((item) => (
            <TimetableItemCard key={item.key} item={item} />
          ))}
        </ul>
      )}
    </li>
  )
}

interface TimetableItemCardProps {
  item: TimetableItem
}

const CARD_CLASS = 'grid gap-0.5 rounded-lg border px-2.5 py-2 text-[0.9rem] leading-tight'

function TimetableItemCard({ item }: TimetableItemCardProps) {
  const m = useMessages(timetableDayColumnMessages)
  switch (item.kind) {
    case 'lesson':
      return (
        <li className={`${CARD_CLASS} border-rule bg-white`}>
          <span className="tabular font-semibold">
            {item.startTime}–{item.endTime}
          </span>
          <span className="font-semibold">{item.groupName}</span>
          <span className="text-ink-2">{item.course}</span>
          {item.isMoved ? <span className="chip chip--navy w-fit">{m.moved}</span> : null}
          {item.room ? (
            <span className="flex items-center gap-1.5 text-ink-3">
              <DoorOpen className="flex-none" size={14} strokeWidth={1.9} aria-hidden="true" />
              {item.room}
            </span>
          ) : null}
          {item.lecturer ? (
            <span className="flex items-center gap-1.5 text-ink-3">
              <UserRound className="flex-none" size={14} strokeWidth={1.9} aria-hidden="true" />
              {item.lecturer}
            </span>
          ) : null}
        </li>
      )
    case 'assignment':
      return (
        <li className={`${CARD_CLASS} border-rule bg-kraft-wash`}>
          <span className="tabular flex items-center gap-1.5 font-semibold">
            <NotebookPen className="flex-none text-kraft-ink" size={14} strokeWidth={1.9} aria-hidden="true" />
            {m.due(item.startTime)}
          </span>
          <span className="font-semibold">{item.title}</span>
          <span className="text-ink-2">{item.groupName}</span>
          <span className={`chip ${HAND_IN_CHIPS[item.status]} w-fit`}>{HAND_IN_LABELS[item.status]}</span>
        </li>
      )
    case 'test':
      return (
        <li className={`${CARD_CLASS} border-rule bg-coral-wash`}>
          <span className="tabular flex items-center gap-1.5 font-semibold">
            <FileQuestion className="flex-none text-coral-deep" size={14} strokeWidth={1.9} aria-hidden="true" />
            {m.test(item.startTime)}
          </span>
          <span className="font-semibold">{item.title}</span>
          <span className="text-ink-2">{item.groupName}</span>
        </li>
      )
    default: {
      const unhandled: never = item
      return unhandled
    }
  }
}
