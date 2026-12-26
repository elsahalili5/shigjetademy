import { defineMessages } from '#/lib/i18n'

export const expenseActionsMessages = defineMessages({
  en: {
    edit: "Edit",
    confirmVoid: "Confirm void",
    keep: "Keep",
    void: "Void",
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
    voidName: ({ name }: { name: string | number }) => `Void ${name}`,
  },
  sq: {
    edit: "Ndrysho",
    confirmVoid: "Konfirmo anulimin",
    keep: "Mbaje",
    void: "Anulo",
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    voidName: ({ name }: { name: string | number }) => `Anulo ${name}`,
  },
})
