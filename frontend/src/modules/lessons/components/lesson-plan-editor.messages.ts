import { defineMessages } from '#/lib/i18n'

export const lessonPlanEditorMessages = defineMessages({
  en: {
    lessonPlan: "lesson plan",
    topic: "Topic",
    whatThisSessionPlans: "What this session plans to cover",
    saveTopic: "Save topic",
    saved: "Saved",
    covered: "Covered",
    whatThisSessionActually: "What this session actually covered",
    saveCovered: "Save covered",
    rescheduledFrom: (slot: string) => `Rescheduled from ${slot}`,
    opensAt: (time: string) => `Opens at ${time}.`,
  },
  sq: {
    lessonPlan: "plani i mësimit",
    topic: "Tema",
    whatThisSessionPlans: "Çfarë planifikon të mbulojë kjo orë",
    saveTopic: "Ruaj temën",
    saved: "U ruajt",
    covered: "E mbuluar",
    whatThisSessionActually: "Çfarë mbuloi realisht kjo orë",
    saveCovered: "Ruaj të mbuluarën",
    rescheduledFrom: (slot: string) => `Zhvendosur nga ${slot}`,
    opensAt: (time: string) => `Hapet në ${time}.`,
  },
})
