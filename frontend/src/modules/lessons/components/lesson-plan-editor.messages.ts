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
    readOnly: "Only the lecturer teaching this lesson can change its plan.",
    noTopicYet: "No topic planned yet.",
    nothingRecordedYet: "Nothing recorded yet.",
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
    readOnly: "Vetëm lektori që jep këtë orë mund ta ndryshojë planin e saj.",
    noTopicYet: "Ende pa temë të planifikuar.",
    nothingRecordedYet: "Ende asgjë e shënuar.",
  },
})
