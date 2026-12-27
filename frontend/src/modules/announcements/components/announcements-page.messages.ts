import { defineMessages } from '#/lib/i18n'

export const announcementsPageMessages = defineMessages({
  en: {
    announcements: "Announcements",
    newAnnouncement: "New announcement",
    yourAnnouncements: "Your announcements",
    announcement: "Announcement",
    subtitle: (organization: string) => `${organization} · official notices`,
  },
  sq: {
    announcements: "Njoftimet",
    newAnnouncement: "Njoftim i ri",
    yourAnnouncements: "Njoftimet tuaja",
    announcement: "Njoftimi",
    subtitle: (organization: string) => `${organization} · njoftime zyrtare`,
  },
})
