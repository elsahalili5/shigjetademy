import { defineMessages } from '#/lib/i18n'

export const invitePageMessages = defineMessages({
  en: {
    invitation: "Invitation",
    acceptInvitation: "Accept invitation",
    joining: "Joining…",
    switchAccount: "Switch account",
    thisInvitationCanT: "This invitation can’t be used",
    askThePersonWho: "Ask the person who invited you to send a new link.",
    goToLogIn: "Go to log in",
    loadingYourInvitation: "Loading your invitation",
    join: (name: string) => `Join ${name}`,
    wrongAccount: ({ invited, signedIn }: { invited: string; signedIn: string }) => `This invitation is for ${invited}, but you’re logged in as ${signedIn}. Switch account to accept it.`,
    invitedYou: ({ name, role, until }: { name: string; role: string; until: string }) => `${name} invited you ${role}. This invitation works until ${until}.`,
    rolePhrases: { OWNER: 'as the owner', ADMIN: 'as a school admin', LECTURER: 'as a lecturer', STUDENT: 'as a student', GUARDIAN: 'as a parent or guardian' },
  },
  sq: {
    invitation: "Ftesë",
    acceptInvitation: "Prano ftesën",
    joining: "Duke u bashkuar…",
    switchAccount: "Ndërro llogarinë",
    thisInvitationCanT: "Kjo ftesë nuk mund të përdoret",
    askThePersonWho: "Kërkojini personit që ju ftoi t’ju dërgojë një lidhje të re.",
    goToLogIn: "Shko te hyrja",
    loadingYourInvitation: "Duke ngarkuar ftesën tuaj",
    join: (name: string) => `Bashkohuni me ${name}`,
    wrongAccount: ({ invited, signedIn }: { invited: string; signedIn: string }) => `Kjo ftesë është për ${invited}, por jeni të identifikuar si ${signedIn}. Ndërroni llogarinë për ta pranuar.`,
    invitedYou: ({ name, role, until }: { name: string; role: string; until: string }) => `${name} ju ftoi ${role}. Kjo ftesë funksionon deri më ${until}.`,
    rolePhrases: { OWNER: 'si pronar', ADMIN: 'si administrator shkolle', LECTURER: 'si ligjërues', STUDENT: 'si nxënës', GUARDIAN: 'si prind ose kujdestar' },
  },
})
