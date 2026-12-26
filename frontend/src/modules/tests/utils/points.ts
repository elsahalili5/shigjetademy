import { localized } from '#/lib/i18n'
/** Whole points, as typed */
export const WHOLE_NUMBER = /^\d+$/

/** "Out of 40 points" */
const POINTS_COPY = localized({
  en: {
    outOf: (max: number) => `Out of ${max} points`,
    result: ({ points, maxPoints }: { points: number; maxPoints: number }) => `${points} / ${maxPoints} points`,
    noLimit: 'No time limit',
    minutes: (minutes: number) => `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`,
    questions: (count: number) => `${count} ${count === 1 ? 'question' : 'questions'}`,
    points: (points: number) => `${points} ${points === 1 ? 'point' : 'points'}`,
  },
  sq: {
    outOf: (max: number) => `Nga ${max} pikë`,
    result: ({ points, maxPoints }: { points: number; maxPoints: number }) => `${points} / ${maxPoints} pikë`,
    noLimit: 'Pa kufi kohe',
    minutes: (minutes: number) => `${minutes} ${minutes === 1 ? 'minutë' : 'minuta'}`,
    questions: (count: number) => `${count} ${count === 1 ? 'pyetje' : 'pyetje'}`,
    points: (points: number) => `${points} ${points === 1 ? 'pikë' : 'pikë'}`,
  },
})

export const getPointsLabel = (maxPoints: number) => POINTS_COPY.outOf(maxPoints)

/** "18 / 40 points" */
export const getResultPointsLabel = ({ points, maxPoints }: { points: number; maxPoints: number }) => POINTS_COPY.result({ points, maxPoints })

/** "45 minutes", or "No time limit" */
export const getTimeLimitLabel = (minutes: number | null) => (minutes === null ? POINTS_COPY.noLimit : POINTS_COPY.minutes(minutes))

/** "3 questions" */
export const getQuestionCountLabel = (count: number) => POINTS_COPY.questions(count)

const SECONDS_PER_MINUTE = 60

/** "12:05" left, or "1:02:05" past an hour */
export const getCountdownLabel = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / SECONDS_PER_MINUTE)
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/** "A", "B", … for an option's place */
export const getOptionLetter = (index: number) => String.fromCharCode(65 + index)

/** "2 points" */
export const getPointsCountLabel = (points: number) => POINTS_COPY.points(points)
