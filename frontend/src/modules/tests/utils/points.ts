/** Whole points, as typed */
export const WHOLE_NUMBER = /^\d+$/

/** "Out of 40 points" */
export const getPointsLabel = (maxPoints: number) => `Out of ${maxPoints} points`

/** "18 / 40 points" */
export const getResultPointsLabel = ({ points, maxPoints }: { points: number; maxPoints: number }) => `${points} / ${maxPoints} points`

/** "45 minutes", or "No time limit" */
export const getTimeLimitLabel = (minutes: number | null) => (minutes === null ? 'No time limit' : `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`)

/** "3 questions" */
export const getQuestionCountLabel = (count: number) => `${count} ${count === 1 ? 'question' : 'questions'}`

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
export const getPointsCountLabel = (points: number) => `${points} ${points === 1 ? 'point' : 'points'}`
