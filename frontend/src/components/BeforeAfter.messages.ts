import { defineMessages } from '#/lib/i18n'

export const beforeAfterMessages = defineMessages({
  en: {
    title: "From paperwork to one dashboard.",
    intro: "Drag across the classroom to see the same term run on paper, and run in Shigjetademy.",
    afterAlt: "The same classroom with Shigjetademy: a teacher at a laptop and monitor showing an attendance dashboard",
    beforeAlt: "A traditional classroom: the teacher's desk buried in paper registers, letters and binders",
    withList: "With Shigjetademy",
    withoutList: "Without Shigjetademy",
    before: "Before",
    slider: "Compare before and after",
    value: (before: number) => `${before}% before, ${100 - before}% after`,
    beforeNotes: ['Paper registers, typed up later', 'Letters and calls to parents', 'Fees tracked in a notebook'],
    afterNotes: [
      { text: 'Register taken in class', detail: '24 of 26 present' },
      { text: 'Families messaged', detail: '2 absences · sent 09:10' },
      { text: 'Payment status live', detail: '23 paid · 3 due' },
    ],
  },
  sq: {
    title: "Nga letrat te një panel i vetëm.",
    intro: "Tërhiqni nëpër klasë për të parë të njëjtin semestër të drejtuar me letra, dhe të drejtuar në Shigjetademy.",
    afterAlt: "E njëjta klasë me Shigjetademy: një mësuese para laptopit dhe monitorit që tregon panelin e prezencës",
    beforeAlt: "Një klasë tradicionale: tavolina e mësueses e mbuluar me regjistra letre, letra dhe dosje",
    withList: "Me Shigjetademy",
    withoutList: "Pa Shigjetademy",
    before: "Më parë",
    slider: "Krahasoni para dhe pas",
    value: (before: number) => `${before}% para, ${100 - before}% pas`,
    beforeNotes: ['Regjistra letre, të shkruar më vonë', 'Letra dhe telefonata me prindërit', 'Pagesat e mbajtura në një fletore'],
    afterNotes: [
      { text: 'Regjistri merret në klasë', detail: '24 nga 26 të pranishëm' },
      { text: 'Familjet njoftohen', detail: '2 mungesa · dërguar 09:10' },
      { text: 'Statusi i pagesave live', detail: '23 paguar · 3 në afat' },
    ],
  },
})
