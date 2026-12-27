import { defineMessages } from '#/lib/i18n'

export const inboxPageMessages = defineMessages({
  en: {
    inbox: "Inbox",
    newMessage: "New message",
    yourConversations: "Your conversations",
    conversation: "Conversation",
    subtitle: (organization: string) => `${organization} · private messages`,
  },
  sq: {
    inbox: "Mesazhet",
    newMessage: "Mesazh i ri",
    yourConversations: "Bisedat tuaja",
    conversation: "Biseda",
    subtitle: (organization: string) => `${organization} · mesazhe private`,
  },
})
