import { getIntlLocale, localized } from '#/lib/i18n'
import type { MyChild } from '@shigjetademy/shared/guardians'

const GREETING_COPY = localized({
  en: { fallback: 'Welcome!', parents: (names: string) => `Welcome, ${names}’s parents!` },
  sq: { fallback: 'Mirë se erdhët!', parents: (names: string) => `Mirë se erdhët, prindërit e ${names}!` },
})

/** "Welcome, Arta’s parents!", or "Welcome, Arta and Besa’s parents!" for several children; plain "Welcome!" until the children are known */
export const getParentsGreeting = (children: MyChild[] | undefined) => {
  if (!children || children.length === 0) return GREETING_COPY.fallback
  const names = new Intl.ListFormat(getIntlLocale() ?? 'en', { style: 'long', type: 'conjunction' }).format(children.map((child) => child.first_name))
  return GREETING_COPY.parents(names)
}
