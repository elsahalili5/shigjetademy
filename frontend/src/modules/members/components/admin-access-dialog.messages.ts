import { defineMessages } from '#/lib/i18n'

export const adminAccessDialogMessages = defineMessages({
  en: {
    inviteASchoolAdmin: "Invite a school admin",
    close: "Close",
    email: "Email",
    sending: "Sending…",
    sendInvitation: "Send invitation",
    saving: "Saving…",
    saveChanges: "Save changes",
    cancel: "Cancel",
    inviteHint: (days: number) => `They get an email with a link that works for ${days} days, and join with exactly the access you choose here.`,
    editAccess: ({ first, last }: { first: string | number; last: string | number }) => `Edit ${first} ${last}’s access`,
    selectedOf: ({ selected, total }: { selected: number; total: number }) => `${selected} of ${total} selected`,
  },
  sq: {
    inviteASchoolAdmin: "Ftoni një administrator shkolle",
    close: "Mbyll",
    email: "Email",
    sending: "Duke dërguar…",
    sendInvitation: "Dërgo ftesën",
    saving: "Duke ruajtur…",
    saveChanges: "Ruaj ndryshimet",
    cancel: "Anulo",
    inviteHint: (days: number) => `Marrin një email me një lidhje që funksionon për ${days} ditë, dhe bashkohen me saktësisht qasjen që zgjidhni këtu.`,
    editAccess: ({ first, last }: { first: string | number; last: string | number }) => `Ndrysho qasjen e ${first} ${last}`,
    selectedOf: ({ selected, total }: { selected: number; total: number }) => `${selected} nga ${total} të zgjedhura`,
  },
})
