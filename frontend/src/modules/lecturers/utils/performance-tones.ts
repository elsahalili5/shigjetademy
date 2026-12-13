import { PASS_MARK_PERCENT } from '@shigjetademy/shared/grades'
import type { LecturerSessionRef } from '@shigjetademy/shared/lecturers'

export type Tone = 'green' | 'kraft' | 'coral' | 'muted'

/** A share people aim to keep high: 90% and up reads well, 60% and up needs a look, under that needs action */
const GOOD_SHARE = 90
const FAIR_SHARE = 60

export const toShareTone = (percent: number | null): Tone => {
  if (percent === null) return 'muted'
  if (percent >= GOOD_SHARE) return 'green'
  if (percent >= FAIR_SHARE) return 'kraft'
  return 'coral'
}

/** Marking within three days reads well, within a week needs a look */
const GOOD_MARKING_DAYS = 3
const FAIR_MARKING_DAYS = 7

export const toMarkingTone = (days: number | null): Tone => {
  if (days === null) return 'muted'
  if (days <= GOOD_MARKING_DAYS) return 'green'
  if (days <= FAIR_MARKING_DAYS) return 'kraft'
  return 'coral'
}

/** A group average reads well at or over the pass mark */
export const toAverageTone = (percent: number | null): Tone => {
  if (percent === null) return 'muted'
  return percent >= PASS_MARK_PERCENT ? 'green' : 'coral'
}

/** The part as a whole percent of the whole; null with nothing to measure */
export const toShare = ({ part, whole }: { part: number; whole: number }) => (whole === 0 ? null : Math.round((part / whole) * 100))

/** Sessions gathered by their group, in the order the groups first appear */
export const groupSessionsByGroup = (sessions: LecturerSessionRef[]) => {
  const groups = new Map<string, LecturerSessionRef[]>()
  for (const session of sessions) groups.set(session.group.id, [...(groups.get(session.group.id) ?? []), session])
  return [...groups.values()]
}
