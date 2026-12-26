import { defineMessages } from '#/lib/i18n'

export const groupScheduleFieldsMessages = defineMessages({
  en: {
    schedule: "Schedule",
    noSchedule: "No schedule",
    addADayAnd: "Add a day and time",
    day: "Day",
    start: "Start",
    end: "End",
    dayAndTime: ({ number }: { number: string | number }) => `Day and time ${number}`,
    removeLabel: ({ label }: { label: string | number }) => `Remove ${label}`,
  },
  sq: {
    schedule: "Orari",
    noSchedule: "Pa orar",
    addADayAnd: "Shtoni një ditë dhe orë",
    day: "Dita",
    start: "Fillon",
    end: "Mbaron",
    dayAndTime: ({ number }: { number: string | number }) => `Dita dhe ora ${number}`,
    removeLabel: ({ label }: { label: string | number }) => `Hiq ${label}`,
  },
})
