import { defineMessages } from '#/lib/i18n'

export const patchworkMessages = defineMessages({
  en: {
    title: "Replace the patchwork your term runs on.",
    without: "Without Shigjetademy: ",
    withPrefix: "With Shigjetademy: ",
    with: "With Shigjetademy",
    five: "Five tools become one place.",
    intro: "Most teaching organizations run on five tools that don’t talk to each other. Shigjetademy puts the same work in one place, so each step feeds the next.",
    pairs: [
      { topic: 'Enrolment', before: 'Enrolments kept in a spreadsheet', after: 'One record per student, from enquiry to report' },
      { topic: 'Attendance', before: 'Registers on paper, typed up later', after: 'Registers tied to the timetable, taken in class' },
      { topic: 'Fees', before: 'Fees tracked from bank statements', after: 'Invoices tied to each enrolment, status at a glance' },
      { topic: 'Reports', before: 'Reports written from scratch each term', after: 'Reports built from grades already recorded' },
      { topic: 'Messages', before: 'Parents reached through group chats', after: 'Messages sent from the same place as everything else' },
    ],
  },
  sq: {
    title: "Zëvendësoni copëzat mbi të cilat funksionon semestri juaj.",
    without: "Pa Shigjetademy: ",
    withPrefix: "Me Shigjetademy: ",
    with: "Me Shigjetademy",
    five: "Pesë mjete bëhen një vend.",
    intro: "Shumica e organizatave mësimore punojnë me pesë mjete që nuk komunikojnë me njëri-tjetrin. Shigjetademy e vendos të njëjtën punë në një vend, që çdo hap të ushqejë tjetrin.",
    pairs: [
      { topic: 'Regjistrimi', before: 'Regjistrimet të mbajtura në një tabelë', after: 'Një kartelë për çdo nxënës, nga interesimi te raporti' },
      { topic: 'Prezenca', before: 'Regjistra letre, të shkruar më vonë', after: 'Regjistra të lidhur me orarin, të marrë në klasë' },
      { topic: 'Pagesat', before: 'Pagesat të ndjekura nga pasqyrat bankare', after: 'Fatura të lidhura me çdo regjistrim, statusi me një shikim' },
      { topic: 'Raportet', before: 'Raporte të shkruara nga e para çdo semestër', after: 'Raporte të ndërtuara nga notat e regjistruara' },
      { topic: 'Mesazhet', before: 'Prindërit të arritur përmes grupeve të bisedave', after: 'Mesazhe të dërguara nga i njëjti vend si gjithçka tjetër' },
    ],
  },
})
