import { defineMessages } from '#/lib/i18n'

export const groupMoveDialogMessages = defineMessages({
  en: {
    moveAStudent: "Move a student",
    theyLeaveThisGroup: "They leave this group and join the other one today.",
    theOtherGroup: "the other group",
    group: "Group",
    chooseAGroup: "Choose a group",
    loading: "Loading…",
    loadMoreGroups: "Load more groups",
    cancel: "Cancel",
    moveStudent: "Move student",
    moveName: ({ name }: { name: string | number }) => `Move ${name}`,
    movedTo: ({ name, target }: { name: string | number; target: string | number }) => `Moved ${name} to ${target}.`,
  },
  sq: {
    moveAStudent: "Zhvendosni një nxënës",
    theyLeaveThisGroup: "Largohen nga ky grup dhe bashkohen me tjetrin sot.",
    theOtherGroup: "grupi tjetër",
    group: "Grupi",
    chooseAGroup: "Zgjidhni një grup",
    loading: "Duke u ngarkuar…",
    loadMoreGroups: "Ngarko më shumë grupe",
    cancel: "Anulo",
    moveStudent: "Zhvendos nxënësin",
    moveName: ({ name }: { name: string | number }) => `Zhvendos ${name}`,
    movedTo: ({ name, target }: { name: string | number; target: string | number }) => `${name} u zhvendos te ${target}.`,
  },
})
