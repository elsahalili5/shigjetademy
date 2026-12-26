import { defineMessages } from '#/lib/i18n'

export const notificationBellMessages = defineMessages({
  en: {
    notifications: "Notifications",
    unread: (count: number) => `Notifications, ${count} unread`,
  },
  sq: {
    notifications: "Njoftimet",
    unread: (count: number) => `Njoftimet, ${count} të palexuara`,
  },
})
