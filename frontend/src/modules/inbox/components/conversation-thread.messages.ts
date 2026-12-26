import { defineMessages } from '#/lib/i18n'

export const conversationThreadMessages = defineMessages({
  en: {
    loading: "Loading",
    pickAConversation: "Pick a conversation",
    chooseOneOnThe: "Choose one on the left, or start a new message.",
    messagesWith: ({ name }: { name: string | number }) => `Messages with ${name}`,
  },
  sq: {
    loading: "Duke u ngarkuar",
    pickAConversation: "Zgjidhni një bisedë",
    chooseOneOnThe: "Zgjidhni një në të majtë, ose nisni një mesazh të ri.",
    messagesWith: ({ name }: { name: string | number }) => `Mesazhet me ${name}`,
  },
})
