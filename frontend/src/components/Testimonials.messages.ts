import { defineMessages } from '#/lib/i18n'

export const testimonialsMessages = defineMessages({
  en: {
    title: "What they say.",
    withQuotes: "Schools, academies and educators on running their term in Shigjetademy.",
    titleNoQuotes: "Shape Shigjetademy with us.",
    noQuotes: "Shigjetademy is new. The first schools, academies and educators are joining now, and what they tell us decides what we build next.",
    alt: "Illustration: a teacher on a screen explaining a lesson while a student follows along on a laptop",
    first: "Become one of our first schools.",
    partner: "Become an early partner",
    liveDemo: "Open the live demo",
    benefitsLabel: "What early partners get",
    benefits: [
      "Help moving your students, classes and timetable in",
      "A direct line to the people who build it",
      "Your requests shape what comes next",
    ],
    choose: "Choose a quote",
    working: "Run your term in Shigjetademy and tell us how it goes. Later, your words could be what the next school reads here.",
    quoteOf: ({ n, count, name }: { n: number; count: number; name: string }) => `Quote ${n} of ${count}, ${name}`,
  },
  sq: {
    title: "Çfarë thonë.",
    withQuotes: "Shkolla, akademi dhe edukatorë për drejtimin e semestrit në Shigjetademy.",
    titleNoQuotes: "Ndërtojeni Shigjetademy me ne.",
    noQuotes: "Shigjetademy është e re. Shkollat, akademitë dhe edukatorët e parë po bashkohen tani, dhe ajo që na tregojnë vendos se çfarë ndërtojmë më pas.",
    alt: "Ilustrim: një mësuese në ekran që shpjegon një mësim ndërsa një nxënës ndjek në laptop",
    first: "Bëhuni një nga shkollat tona të para.",
    partner: "Bëhuni partner i hershëm",
    liveDemo: "Hapni demon live",
    benefitsLabel: "Çfarë marrin partnerët e hershëm",
    benefits: [
      "Ndihmë për të sjellë nxënësit, klasat dhe orarin",
      "Lidhje e drejtpërdrejtë me njerëzit që e ndërtojnë",
      "Kërkesat tuaja përcaktojnë çfarë vjen më pas",
    ],
    choose: "Zgjidhni një citim",
    working: "Drejtoni semestrin në Shigjetademy dhe na tregoni si shkon. Më vonë, fjalët tuaja mund të jenë ato që lexon këtu shkolla tjetër.",
    quoteOf: ({ n, count, name }: { n: number; count: number; name: string }) => `Citimi ${n} nga ${count}, ${name}`,
  },
})
