import { defineMessages } from '#/lib/i18n'

export const studentReportPageMessages = defineMessages({
  en: {
    backToReports: "Back to reports",
    studentReport: "Student report",
    report: "Report",
    reportCard: "Report card",
    certificate: "Certificate",
    print: "Print",
    studentNotFound: "Student not found.",
    theyArenTIn: "They aren’t in any of the groups you can read reports for.",
    noGroupsToReport: "No groups to report on.",
    theStudentSGroups: "The student’s groups you reach show here.",
    termAverage: "Term average",
    pointsAcross: ({ points, max, groups }: { points: number; max: number; groups: number }) => `${points} of ${max} points across ${groups === 1 ? 'one group' : `${groups} groups`}`,
    nothing: 'Nothing marked yet.',
  },
  sq: {
    backToReports: "Kthehu te raportet",
    studentReport: "Raporti i nxënësit",
    report: "Raporti",
    reportCard: "Dëftesa",
    certificate: "Certifikata",
    print: "Printo",
    studentNotFound: "Nxënësi nuk u gjet.",
    theyArenTIn: "Nuk janë në asnjë nga grupet për të cilat mund të lexoni raporte.",
    noGroupsToReport: "Asnjë grup për të raportuar.",
    theStudentSGroups: "Grupet e nxënësit që arrini ju shfaqen këtu.",
    termAverage: "Mesatarja e semestrit",
    pointsAcross: ({ points, max, groups }: { points: number; max: number; groups: number }) => `${points} nga ${max} pikë në ${groups === 1 ? 'një grup' : `${groups} grupe`}`,
    nothing: 'Ende asgjë e vlerësuar.',
  },
})
