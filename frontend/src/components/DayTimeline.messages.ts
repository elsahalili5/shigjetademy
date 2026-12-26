import { defineMessages } from '#/lib/i18n'

export const dayTimelineMessages = defineMessages({
  en: {
    title: "One school day in Shigjetademy.",
    intro: "From the first bell to the last message home, every step lands in the same system and feeds the next. Scroll through an illustrative day at a school.",
    moments: [
      { tag: 'Timetable', title: 'Teachers open today’s classes', body: 'Every teacher sees their classes, rooms and times for the day. No printed rota to chase.', meta: '6 classes · 4 rooms' },
      { tag: 'Attendance', title: 'Register taken in Room 204', body: 'Grade 9 Mathematics: attendance is marked in class, straight into the student records.', meta: '24 of 26 present' },
      { tag: 'Messages', title: 'Two families hear about an absence', body: 'Parents of the two absent students get a message from the school, from the same register.', meta: '2 messages sent' },
      { tag: 'Payments', title: 'A tuition invoice is paid', body: 'The office sees INV-0412 marked paid. The class fee overview updates for everyone who needs it.', meta: '€60 · Paid' },
      { tag: 'Grades', title: 'Unit 3 test scores go in', body: 'Scores are entered once, into the class gradebook, where the term report will read them.', meta: 'Class average 7.8' },
      { tag: 'Reports', title: 'Progress notes are ready', body: 'Grades and attendance are already in place for the end-of-term progress report.', meta: 'Term report · draft' },
    ],
  },
  sq: {
    title: "Një ditë shkolle në Shigjetademy.",
    intro: "Nga zilja e parë te mesazhi i fundit për në shtëpi, çdo hap mbërrin në të njëjtin sistem dhe ushqen tjetrin. Lëvizni nëpër një ditë ilustruese në një shkollë.",
    moments: [
      { tag: 'Orari', title: 'Mësuesit hapin klasat e sotme', body: 'Çdo mësues sheh klasat, sallat dhe oraret e ditës. Pa orare të shtypura për të ndjekur.', meta: '6 klasa · 4 salla' },
      { tag: 'Prezenca', title: 'Regjistri merret në sallën 204', body: 'Matematikë, klasa 9: prezenca shënohet në klasë, drejt në kartelat e nxënësve.', meta: '24 nga 26 të pranishëm' },
      { tag: 'Mesazhet', title: 'Dy familje njoftohen për një mungesë', body: 'Prindërit e dy nxënësve që mungojnë marrin një mesazh nga shkolla, nga i njëjti regjistër.', meta: '2 mesazhe të dërguara' },
      { tag: 'Pagesat', title: 'Paguhet një faturë shkollimi', body: 'Zyra sheh INV-0412 të shënuar si të paguar. Pasqyra e pagesave të klasës përditësohet për këdo që i duhet.', meta: '€60 · Paguar' },
      { tag: 'Notat', title: 'Hidhen pikët e testit të njësisë 3', body: 'Pikët futen një herë, në regjistrin e notave të klasës, ku do t’i lexojë raporti i semestrit.', meta: 'Mesatarja e klasës 7.8' },
      { tag: 'Raportet', title: 'Shënimet e përparimit janë gati', body: 'Notat dhe prezenca janë tashmë në vend për raportin e përparimit në fund të semestrit.', meta: 'Raporti i semestrit · draft' },
    ],
  },
})
