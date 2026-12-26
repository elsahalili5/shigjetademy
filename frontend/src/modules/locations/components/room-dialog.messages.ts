import { defineMessages } from '#/lib/i18n'

export const roomDialogMessages = defineMessages({
  en: {
    addARoom: "Add a room",
    aRoomAtThis: "A room at this location, like Room 101.",
    name: "Name",
    room101: "Room 101",
    cancel: "Cancel",
    saveChanges: "Save changes",
    addRoom: "Add room",
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
    capacityOptional: 'Capacity (optional)',
  },
  sq: {
    addARoom: "Shtoni një sallë",
    aRoomAtThis: "Një sallë në këtë vendndodhje, si Salla 101.",
    name: "Emri",
    room101: "Salla 101",
    cancel: "Anulo",
    saveChanges: "Ruaj ndryshimet",
    addRoom: "Shto sallë",
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    capacityOptional: 'Kapaciteti (opsional)',
  },
})
