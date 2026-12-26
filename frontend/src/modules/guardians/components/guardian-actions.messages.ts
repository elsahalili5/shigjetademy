import { defineMessages } from '#/lib/i18n'

export const guardianActionsMessages = defineMessages({
  en: {
    theLinkStopsWorking: "The link stops working.",
    revoke: "Revoke",
    theirRecordAndOther: "Their record and other children stay.",
    unlink: "Unlink",
    edit: "Edit",
    inviteToLogIn2: "Invite to log in",
    resend: "Resend",
    revokeInvitationTo: ({ name }: { name: string | number }) => `Revoke invitation to ${name}`,
    unlinkName: ({ name }: { name: string | number }) => `Unlink ${name}`,
    actionsFor: ({ name }: { name: string | number }) => `Actions for ${name}`,
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
    inviteToLogIn: ({ name }: { name: string | number }) => `Invite ${name} to log in`,
    resendTo: ({ name }: { name: string | number }) => `Resend invitation to ${name}`,
  },
  sq: {
    theLinkStopsWorking: "Lidhja nuk funksionon më.",
    revoke: "Anulo ftesën",
    theirRecordAndOther: "Kartela e tyre dhe fëmijët e tjerë mbeten.",
    unlink: "Shkëput",
    edit: "Ndrysho",
    inviteToLogIn2: "Fto të hyjë",
    resend: "Ridërgo",
    revokeInvitationTo: ({ name }: { name: string | number }) => `Anulo ftesën për ${name}`,
    unlinkName: ({ name }: { name: string | number }) => `Shkëput ${name}`,
    actionsFor: ({ name }: { name: string | number }) => `Veprimet për ${name}`,
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    inviteToLogIn: ({ name }: { name: string | number }) => `Fto ${name} të hyjë`,
    resendTo: ({ name }: { name: string | number }) => `Ridërgo ftesën për ${name}`,
  },
})
