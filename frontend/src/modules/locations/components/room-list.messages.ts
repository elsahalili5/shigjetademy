import { defineMessages } from '#/lib/i18n'

export const roomListMessages = defineMessages({
  en: {
    rooms: "Rooms",
    addRoom: "Add room",
    loading: "Loading…",
    noRoomsYet: "No rooms yet.",
    thisCanTBe: "This can’t be undone.",
    remove: "Remove",
    keep: "Keep",
    removeName: ({ name }: { name: string | number }) => `Remove ${name}`,
  },
  sq: {
    rooms: "Sallat",
    addRoom: "Shto sallë",
    loading: "Duke u ngarkuar…",
    noRoomsYet: "Ende pa salla.",
    thisCanTBe: "Kjo nuk mund të zhbëhet.",
    remove: "Hiq",
    keep: "Mbaje",
    removeName: ({ name }: { name: string | number }) => `Hiq ${name}`,
  },
})
