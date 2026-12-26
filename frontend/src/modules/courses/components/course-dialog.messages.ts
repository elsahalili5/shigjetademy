import { defineMessages } from '#/lib/i18n'

export const courseDialogMessages = defineMessages({
  en: {
    addACourse: "Add a course",
    somethingYourOrganizationTeaches: "Something your organization teaches. Groups are opened from it.",
    name: "Name",
    level: "Level",
    department: "Department",
    chooseADepartment: "Choose a department",
    cancel: "Cancel",
    saveChanges: "Save changes",
    addCourse: "Add course",
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
    codeOptional: 'Code (optional)',
    descriptionOptional: 'Description (optional)',
  },
  sq: {
    addACourse: "Shtoni një kurs",
    somethingYourOrganizationTeaches: "Diçka që jep organizata juaj. Grupet hapen prej tij.",
    name: "Emri",
    level: "Niveli",
    department: "Departamenti",
    chooseADepartment: "Zgjidhni një departament",
    cancel: "Anulo",
    saveChanges: "Ruaj ndryshimet",
    addCourse: "Shto kurs",
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    codeOptional: 'Kodi (opsional)',
    descriptionOptional: 'Përshkrimi (opsional)',
  },
})
