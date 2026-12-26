import { defineMessages } from '#/lib/i18n'

export const dangerZoneSectionMessages = defineMessages({
  en: {
    dangerZone: "Danger zone",
    deactivateTheOrganization: "Deactivate the organization",
    deactivateOrganization: "Deactivate organization…",
    everyoneLosesAccessUntil: "Everyone loses access until you reactivate it.",
    organizationName: "Organization name",
    yourPassword: "Your password",
    cancel: "Cancel",
    deactivating: "Deactivating…",
    deactivate: "Deactivate",
    nobody: (name: string) => `Nobody in ${name} can use Shigjetademy until you reactivate it here. Its data stays as it is.`,
    deactivateName: ({ name }: { name: string | number }) => `Deactivate ${name}`,
    typeStart: 'Type',
    typeEnd: 'to confirm.',
  },
  sq: {
    dangerZone: "Zona e rrezikut",
    deactivateTheOrganization: "Çaktivizoni organizatën",
    deactivateOrganization: "Çaktivizo organizatën…",
    everyoneLosesAccessUntil: "Të gjithë humbasin qasjen derisa ta riaktivizoni.",
    organizationName: "Emri i organizatës",
    yourPassword: "Fjalëkalimi juaj",
    cancel: "Anulo",
    deactivating: "Duke çaktivizuar…",
    deactivate: "Çaktivizo",
    nobody: (name: string) => `Askush në ${name} nuk mund ta përdorë Shigjetademy derisa ta riaktivizoni këtu. Të dhënat e saj mbeten siç janë.`,
    deactivateName: ({ name }: { name: string | number }) => `Çaktivizo ${name}`,
    typeStart: 'Shkruani',
    typeEnd: 'për ta konfirmuar.',
  },
})
