import { defineMessages } from '#/lib/i18n'

export const assignmentFormFieldsMessages = defineMessages({
  en: {
    title: "Title",
    instructions: "Instructions",
    dueDay: "Due day",
    dueTime: "Due time",
    acceptLateHandIns: "Accept late hand-ins",
    handInsAfterThe: "Hand-ins after the due date are taken and marked late. Turn off to close hand-ins at the due date.",
    maxPoints: "Max points",
    optional: "Optional",
    file: "File",
    optionalReplacesTheSaved: "Optional, replaces the saved file",
    optionalUpTo20: "Optional, up to 20 MB",
    timesIn: (zone: string) => `Times are in the school’s time zone, ${zone}.`,
    removeSaved: (name: string) => `Remove the saved file, ${name}`,
  },
  sq: {
    title: "Titulli",
    instructions: "Udhëzimet",
    dueDay: "Dita e afatit",
    dueTime: "Ora e afatit",
    acceptLateHandIns: "Prano dorëzime me vonesë",
    handInsAfterThe: "Dorëzimet pas afatit pranohen dhe shënohen me vonesë. Çaktivizojeni për të mbyllur dorëzimet në afat.",
    maxPoints: "Pikët maksimale",
    optional: "Opsionale",
    file: "Skedari",
    optionalReplacesTheSaved: "Opsional, zëvendëson skedarin e ruajtur",
    optionalUpTo20: "Opsional, deri në 20 MB",
    timesIn: (zone: string) => `Oraret janë në zonën kohore të shkollës, ${zone}.`,
    removeSaved: (name: string) => `Hiq skedarin e ruajtur, ${name}`,
  },
})
