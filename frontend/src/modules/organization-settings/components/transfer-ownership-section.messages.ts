import { defineMessages } from '#/lib/i18n'

export const transferOwnershipSectionMessages = defineMessages({
  en: {
    transferOwnership: "Transfer ownership",
    loading: "Loading",
    schoolAdmins: "school admins",
    ownershipCanOnlyGo: "Ownership can only go to a school admin. Invite one first.",
    goToMembers: "Go to Members",
    transferOwnership2: "Transfer ownership…",
    newOwner: "New owner",
    chooseASchoolAdmin: "Choose a school admin",
    yourPassword: "Your password",
    cancel: "Cancel",
    transferring: "Transferring…",
    intro: (name: string) => `Make one of your school admins the owner of ${name}. You stay on as a school admin who can do everything, but you lose the owner’s pages, including these settings.`,
    becomesOwner: ({ name }: { name: string | number }) => `The person you choose becomes the owner of ${name}.`,
  },
  sq: {
    transferOwnership: "Transferoni pronësinë",
    loading: "Duke u ngarkuar",
    schoolAdmins: "administratorët e shkollës",
    ownershipCanOnlyGo: "Pronësia mund t’i kalojë vetëm një administratori shkolle. Ftoni fillimisht një të tillë.",
    goToMembers: "Shko te Anëtarët",
    transferOwnership2: "Transfero pronësinë…",
    newOwner: "Pronari i ri",
    chooseASchoolAdmin: "Zgjidhni një administrator shkolle",
    yourPassword: "Fjalëkalimi juaj",
    cancel: "Anulo",
    transferring: "Duke transferuar…",
    intro: (name: string) => `Bëni një nga administratorët e shkollës pronar të ${name}. Ju mbeteni administrator shkolle që mund të bëjë gjithçka, por humbni faqet e pronarit, përfshirë këto cilësime.`,
    becomesOwner: ({ name }: { name: string | number }) => `Personi që zgjidhni bëhet pronar i ${name}.`,
  },
})
