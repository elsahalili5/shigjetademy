import { defineMessages } from '#/lib/i18n'

export const discussionsPageMessages = defineMessages({
  en: {
    groupsDiscussions: "Groups & Discussions",
    showTopicsFrom: "Show topics from",
    allMyGroupsAnd: "All my groups and courses",
    yourTopics: "Your topics",
    topic: "Topic",
    newTopic: 'New topic',
    subtitle: (organization: string) => `${organization} · conversations in your groups and courses`,
  },
  sq: {
    groupsDiscussions: "Grupet & diskutimet",
    showTopicsFrom: "Shfaq temat nga",
    allMyGroupsAnd: "Të gjitha grupet dhe kurset e mia",
    yourTopics: "Temat tuaja",
    topic: "Tema",
    newTopic: 'Temë e re',
    subtitle: (organization: string) => `${organization} · biseda në grupet dhe kurset tuaja`,
  },
})
