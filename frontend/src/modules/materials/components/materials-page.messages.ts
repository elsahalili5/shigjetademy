import { defineMessages } from '#/lib/i18n'

export const materialsPageMessages = defineMessages({
  en: {
    learningMaterials: "Learning materials",
    groupsAndCourses: "groups and courses",
    youAreNotIn: "You are not in a group or course yet.",
    materialsShowForThe: "Materials show for the groups and courses you belong to.",
    groupOrCourse: "Group or course",
    archived: (kind: 'GROUP' | 'COURSE') => `This ${kind === 'GROUP' ? 'group' : 'course'} is archived. Its materials stay readable, and nothing new can be added.`,
    addMaterial: 'Add material',
    subtitle: 'files, links and notes for your groups and courses',
  },
  sq: {
    learningMaterials: "Materialet mësimore",
    groupsAndCourses: "grupet dhe kurset",
    youAreNotIn: "Ende nuk jeni në një grup ose kurs.",
    materialsShowForThe: "Materialet shfaqen për grupet dhe kurset ku bëni pjesë.",
    groupOrCourse: "Grupi ose kursi",
    archived: (kind: 'GROUP' | 'COURSE') => `Ky ${kind === 'GROUP' ? 'grup' : 'kurs'} është arkivuar. Materialet e tij mbeten të lexueshme, dhe nuk mund të shtohet asgjë e re.`,
    addMaterial: 'Shto material',
    subtitle: 'skedarë, lidhje dhe shënime për grupet dhe kurset tuaja',
  },
})
