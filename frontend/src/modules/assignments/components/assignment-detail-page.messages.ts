import { defineMessages } from '#/lib/i18n'

export const assignmentDetailPageMessages = defineMessages({
  en: {
    assignment: "Assignment",
    homeworkForAGroup: "Homework for a group",
    backToAssignments: "Back to Assignments",
    assignmentNotFound: "Assignment not found.",
    itMayHaveBeen: "It may have been removed, or the link is old.",
    instructions: "Instructions",
    handIns: "Hand-ins",
    noStudentsInThis: "No students in this group.",
    studentsEnrolledInThe: "Students enrolled in the group show here with their hand-ins.",
    subtitle: ({ group, course, due }: { group: string | number; course: string | number; due: string | number }) => `${group} · ${course} · Due ${due}`,
  },
  sq: {
    assignment: "Detyra",
    homeworkForAGroup: "Detyrë shtëpie për një grup",
    backToAssignments: "Kthehu te Detyrat",
    assignmentNotFound: "Detyra nuk u gjet.",
    itMayHaveBeen: "Mund të jetë hequr, ose lidhja është e vjetër.",
    instructions: "Udhëzimet",
    handIns: "Dorëzimet",
    noStudentsInThis: "Asnjë nxënës në këtë grup.",
    studentsEnrolledInThe: "Nxënësit e regjistruar në grup shfaqen këtu me dorëzimet e tyre.",
    subtitle: ({ group, course, due }: { group: string | number; course: string | number; due: string | number }) => `${group} · ${course} · Afati ${due}`,
  },
})
