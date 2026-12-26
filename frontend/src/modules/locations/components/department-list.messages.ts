import { defineMessages } from '#/lib/i18n'

export const departmentListMessages = defineMessages({
  en: {
    noDepartmentsYet: "No departments yet.",
    addTheDepartmentsYour: "Add the departments your organization is organised by.",
    theOwnerHasnT: "The owner hasn’t added any yet.",
    noLocation: "No location",
    thisCanTBe: "This can’t be undone.",
    remove: "Remove",
    keep: "Keep",
    removeName: ({ name }: { name: string | number }) => `Remove ${name}`,
  },
  sq: {
    noDepartmentsYet: "Ende pa departamente.",
    addTheDepartmentsYour: "Shtoni departamentet sipas të cilave është organizuar organizata juaj.",
    theOwnerHasnT: "Pronari ende nuk ka shtuar asnjë.",
    noLocation: "Pa vendndodhje",
    thisCanTBe: "Kjo nuk mund të zhbëhet.",
    remove: "Hiq",
    keep: "Mbaje",
    removeName: ({ name }: { name: string | number }) => `Hiq ${name}`,
  },
})
