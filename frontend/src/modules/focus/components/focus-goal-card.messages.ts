import { defineMessages } from '#/lib/i18n'

export const focusGoalCardMessages = defineMessages({
  en: {
    yourGoals: "Your goals",
    smallEnoughToFinish: "Small enough to finish, one at a time",
    whatWillYouWork: "What will you work on?",
    addTheNextGoal: "Add the next goal",
    finishTheMathsHomework: "Finish the maths homework, exercises 1 to 10",
    addGoal: "Add goal",
    goals: "Goals",
    everyGoalReachedAdd: "Every goal reached. Add another or take a break.",
    removeGoal: ({ goal }: { goal: string | number }) => `Remove ${goal}`,
    doneOf: ({ done, total }: { done: number; total: number }) => `${done} of ${total} done`,
  },
  sq: {
    yourGoals: "Qëllimet tuaja",
    smallEnoughToFinish: "Aq të vogla sa t’i përfundoni, një nga një",
    whatWillYouWork: "Për çfarë do të punoni?",
    addTheNextGoal: "Shtoni qëllimin e radhës",
    finishTheMathsHomework: "Mbaroni detyrat e matematikës, ushtrimet 1 deri në 10",
    addGoal: "Shto qëllim",
    goals: "Qëllimet",
    everyGoalReachedAdd: "Çdo qëllim u arrit. Shtoni një tjetër ose bëni një pushim.",
    removeGoal: ({ goal }: { goal: string | number }) => `Hiq ${goal}`,
    doneOf: ({ done, total }: { done: number; total: number }) => `${done} nga ${total} të kryera`,
  },
})
