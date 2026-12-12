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
