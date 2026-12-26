import { defineMessages } from '#/lib/i18n'

export const departmentDialogMessages = defineMessages({
  en: {
    addADepartment: "Add a department",
    aPartOfYour: "A part of your organization, like Languages or Sciences.",
    name: "Name",
    languages: "Languages",
    location: "Location",
    optional: "Optional",
    noLocation: "No location",
    cancel: "Cancel",
    saveChanges: "Save changes",
    addDepartment: "Add department",
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
    descriptionOptional: 'Description (optional)',
  },
  sq: {
    addADepartment: "Shtoni një departament",
    aPartOfYour: "Një pjesë e organizatës suaj, si Gjuhët ose Shkencat.",
    name: "Emri",
    languages: "Gjuhët",
    location: "Vendndodhja",
    optional: "Opsionale",
    noLocation: "Pa vendndodhje",
    cancel: "Anulo",
    saveChanges: "Ruaj ndryshimet",
    addDepartment: "Shto departament",
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    descriptionOptional: 'Përshkrimi (opsional)',
  },
})
