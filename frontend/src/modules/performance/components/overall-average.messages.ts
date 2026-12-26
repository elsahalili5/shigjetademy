import { defineMessages } from '#/lib/i18n'

export const overallAverageMessages = defineMessages({
  en: {
    overallAverage: "Overall average",
    pointsAcross: ({ points, max, groups }: { points: number; max: number; groups: number }) => `${points} of ${max} points across ${groups === 1 ? 'one group' : `${groups} groups`}`,
    nothing: 'Nothing marked yet.',
  },
  sq: {
    overallAverage: "Mesatarja e përgjithshme",
    pointsAcross: ({ points, max, groups }: { points: number; max: number; groups: number }) => `${points} nga ${max} pikë në ${groups === 1 ? 'një grup' : `${groups} grupe`}`,
    nothing: 'Ende asgjë e vlerësuar.',
  },
})
