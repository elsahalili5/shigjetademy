import { defineMessages } from '#/lib/i18n'

export const academicYearDialogMessages = defineMessages({
  en: {
    addASchoolYear: "Add a school year",
    theDatesYourOrganization: "The dates your organization teaches between, from the first day to the last.",
    starts: "Starts",
    ends: "Ends",
    name: "Name",
    currentYear: "Current year",
    cancel: "Cancel",
    saveChanges: "Save changes",
    addYear: "Add year",
    yourFirstYearIs: "Your first year is always the current one.",
    toChangeThisMake: "To change this, make another year current.",
    theCurrentYearStops: "The current year stops being current.",
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
  },
  sq: {
    addASchoolYear: "Shtoni një vit shkollor",
    theDatesYourOrganization: "Datat ndërmjet të cilave jep mësim organizata juaj, nga dita e parë te e fundit.",
    starts: "Fillon",
    ends: "Mbaron",
    name: "Emri",
    currentYear: "Viti aktual",
    cancel: "Anulo",
    saveChanges: "Ruaj ndryshimet",
    addYear: "Shto vit",
    yourFirstYearIs: "Viti juaj i parë është gjithmonë aktual.",
    toChangeThisMake: "Për ta ndryshuar, bëni aktual një vit tjetër.",
    theCurrentYearStops: "Viti aktual nuk do të jetë më aktual.",
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
  },
})
