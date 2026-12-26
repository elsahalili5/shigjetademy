import { defineMessages } from '#/lib/i18n'

export const locationListMessages = defineMessages({
  en: {
    noLocationsYet: "No locations yet.",
    addYourCampusesOr: "Add your campuses or branches, starting with the main one.",
    theOwnerHasnT: "The owner hasn’t added any yet.",
    mainLocation: "Main location",
    noAddressAdded: "No address added",
    itsDepartmentsStayWithout: "Its departments stay, without a location.",
    remove: "Remove",
    keep: "Keep",
    anotherLocationTakesOver: "Another location takes over as main.",
    newMainLocation: "New main location",
    chooseALocation: "Choose a location",
    removeName: ({ name }: { name: string | number }) => `Remove ${name}`,
  },
  sq: {
    noLocationsYet: "Ende pa vendndodhje.",
    addYourCampusesOr: "Shtoni kampuset ose degët tuaja, duke filluar me kryesoren.",
    theOwnerHasnT: "Pronari ende nuk ka shtuar asnjë.",
    mainLocation: "Vendndodhja kryesore",
    noAddressAdded: "Pa adresë",
    itsDepartmentsStayWithout: "Departamentet e saj mbeten, pa vendndodhje.",
    remove: "Hiq",
    keep: "Mbaje",
    anotherLocationTakesOver: "Një vendndodhje tjetër bëhet kryesore.",
    newMainLocation: "Vendndodhja e re kryesore",
    chooseALocation: "Zgjidhni një vendndodhje",
    removeName: ({ name }: { name: string | number }) => `Hiq ${name}`,
  },
})
