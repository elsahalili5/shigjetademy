import { defineMessages } from '#/lib/i18n'

export const testimonialsMessages = defineMessages({
  en: {
    title: "What they say.",
    withQuotes: "Schools, academies and educators on running their term in Shigjetademy.",
    noQuotes: "Shigjetademy is new, and the first schools, academies and educators are joining now.",
    alt: "Illustration: a teacher on a screen explaining a lesson while a student follows along on a laptop",
    first: "Your story could be the first one here.",
    partner: "Become an early partner",
    choose: "Choose a quote",
    working: "We are working closely with our first organizations. Run your term in Shigjetademy, tell us how it goes, and your words could be what the next school reads.",
    quoteOf: ({ n, count, name }: { n: number; count: number; name: string }) => `Quote ${n} of ${count}, ${name}`,
  },
  sq: {
    title: "Çfarë thonë.",
    withQuotes: "Shkolla, akademi dhe edukatorë për drejtimin e semestrit në Shigjetademy.",
    noQuotes: "Shigjetademy është e re, dhe shkollat, akademitë dhe edukatorët e parë po bashkohen tani.",
    alt: "Ilustrim: një mësuese në ekran që shpjegon një mësim ndërsa një nxënës ndjek në laptop",
    first: "Historia juaj mund të jetë e para këtu.",
    partner: "Bëhuni partner i hershëm",
    choose: "Zgjidhni një citim",
    working: "Po punojmë ngushtë me organizatat tona të para. Drejtoni semestrin në Shigjetademy, na tregoni si shkon, dhe fjalët tuaja mund të jenë ato që lexon shkolla tjetër.",
    quoteOf: ({ n, count, name }: { n: number; count: number; name: string }) => `Citimi ${n} nga ${count}, ${name}`,
  },
})
