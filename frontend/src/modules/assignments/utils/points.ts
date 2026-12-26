import { localized } from '#/lib/i18n'
/** "Out of 20 points", or "No points" for an assignment marked with feedback only */
const POINTS_COPY = localized({
  en: {
    none: 'No points',
    outOf: (max: number) => `Out of ${max} points`,
    mark: ({ points, maxPoints }: { points: number; maxPoints: number }) => `${points} / ${maxPoints} points`,
    noLate: 'No late hand-ins',
  },
  sq: {
    none: 'Pa pikë',
    outOf: (max: number) => `Nga ${max} pikë`,
    mark: ({ points, maxPoints }: { points: number; maxPoints: number }) => `${points} / ${maxPoints} pikë`,
    noLate: 'Pa dorëzime me vonesë',
  },
})

export const getPointsLabel = (maxPoints: number | null) => (maxPoints === null ? POINTS_COPY.none : POINTS_COPY.outOf(maxPoints))

/** "18 / 20 points" */
export const getMarkPointsLabel = ({ points, maxPoints }: { points: number; maxPoints: number }) => POINTS_COPY.mark({ points, maxPoints })

/** Read during render, so it follows the language */
export const getNoLateHandInsLabel = () => POINTS_COPY.noLate
