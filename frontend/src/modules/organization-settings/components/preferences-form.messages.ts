import { defineMessages } from '#/lib/i18n'

export const preferencesFormMessages = defineMessages({
  en: {
    generalPreferences: "General preferences",
    timeZone: "Time zone",
    firstDayOfThe: "First day of the week",
    dateFormat: "Date format",
    letStudentsMessageTeachers: "Let students message teachers and admins",
    studentsCanWriteTo: "Students can write to the lecturers of their groups and to the school’s admins, and they can write back. When it is off, their existing conversations stay readable.",
    tellParentsWhenTheir: "Tell parents when their child is absent",
    whenAStudentIs: "When a student is marked absent, their parents get a notification and an email about 10 minutes later. A mark changed back before then tells nobody.",
    saving: "Saving…",
    savePreferences: "Save preferences",
    thePreferencesAreSaved: "The preferences are saved.",
    datesLook: (example: string) => `Dates look like ${example}`,
  },
  sq: {
    generalPreferences: "Preferencat e përgjithshme",
    timeZone: "Zona kohore",
    firstDayOfThe: "Dita e parë e javës",
    dateFormat: "Formati i datës",
    letStudentsMessageTeachers: "Lejo nxënësit t’u shkruajnë mësuesve dhe administratorëve",
    studentsCanWriteTo: "Nxënësit mund t’u shkruajnë ligjëruesve të grupeve të tyre dhe administratorëve të shkollës, dhe ata mund t’u përgjigjen. Kur është çaktivizuar, bisedat ekzistuese mbeten të lexueshme.",
    tellParentsWhenTheir: "Njoftoni prindërit kur fëmija mungon",
    whenAStudentIs: "Kur një nxënës shënohet si mungues, prindërit marrin një njoftim dhe një email rreth 10 minuta më vonë. Një shënim i ndryshuar para kësaj nuk njofton askënd.",
    saving: "Duke ruajtur…",
    savePreferences: "Ruaj preferencat",
    thePreferencesAreSaved: "Preferencat u ruajtën.",
    datesLook: (example: string) => `Datat duken si ${example}`,
  },
})
