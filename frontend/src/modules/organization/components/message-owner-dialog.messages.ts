import { defineMessages } from '#/lib/i18n'

export const messageOwnerDialogMessages = defineMessages({
  en: {
    messageOwner: 'Message the owner',
    title: 'Message the owner',
    subtitle: ({ name, email }: { name: string; email: string }) => `To ${name} (${email}). They get it by email and in their notifications. Replies come to your email.`,
    subject: 'Subject',
    message: 'Message',
    send: 'Send message',
    sent: ({ name }: { name: string }) => `Message sent to ${name}.`,
  },
  sq: {
    messageOwner: 'Shkruani pronarit',
    title: 'Shkruani pronarit',
    subtitle: ({ name, email }: { name: string; email: string }) => `Për ${name} (${email}). E merr me email dhe te njoftimet. Përgjigjet vijnë në emailin tuaj.`,
    subject: 'Tema',
    message: 'Mesazhi',
    send: 'Dërgoni mesazhin',
    sent: ({ name }: { name: string }) => `Mesazhi iu dërgua ${name}.`,
  },
})
