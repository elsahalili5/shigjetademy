import { defineMessages } from '#/lib/i18n'

export const lecturerInviteDialogMessages = defineMessages({
  en: {
    inviteToLogIn: "Invite to log in",
    email: "Email",
    cancel: "Cancel",
    sending: "Sending…",
    sendInvitation: "Send invitation",
    inviteName: ({ name }: { name: string | number }) => `Invite ${name} to log in`,
    inviteHint: ({ days }: { days: string | number }) => `They get an email with a link that works for ${days} days. Their login is linked to this record.`,
  },
  sq: {
    inviteToLogIn: "Fto të hyjë",
    email: "Email",
    cancel: "Anulo",
    sending: "Duke dërguar…",
    sendInvitation: "Dërgo ftesën",
    inviteName: ({ name }: { name: string | number }) => `Fto ${name} të hyjë`,
    inviteHint: ({ days }: { days: string | number }) => `Marrin një email me një lidhje që funksionon për ${days} ditë. Llogaria e tyre lidhet me këtë kartelë.`,
  },
})
