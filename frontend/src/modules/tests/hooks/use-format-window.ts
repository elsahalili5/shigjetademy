import { formatTime } from '#/lib/format'
import { useFormatDate, useFormatDateTime } from '#/lib/use-format-date'

/** "12 Dec 2026, 7:55 PM – 11:00 PM" on one day, both dates in full across days */
export function useFormatWindow() {
  const formatDate = useFormatDate()
  const formatDateTime = useFormatDateTime()
  return ({ opensAt, closesAt }: { opensAt: string; closesAt: string | null }) => {
    if (!closesAt) return formatDateTime(opensAt)
    const isSameDay = formatDate(opensAt) === formatDate(closesAt)
    return `${formatDateTime(opensAt)} – ${isSameDay ? formatTime(closesAt) : formatDateTime(closesAt)}`
  }
}
