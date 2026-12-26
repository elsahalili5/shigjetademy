import { localized } from '#/lib/i18n'
export const PROFILE_TABS = ['details', 'password', 'organizations'] as const

export type ProfileTab = (typeof PROFILE_TABS)[number]

export const PROFILE_TAB_LABELS = localized({
  en: {
    details: 'Personal details',
    password: 'Password',
    organizations: 'Organizations',
  } satisfies Record<ProfileTab, string>,
  sq: {
    details: "Të dhënat personale",
    password: "Fjalëkalimi",
    organizations: "Organizatat",
  },
})

/** What the profile page keeps in the address: the tab, left out for the first one */
export type ProfileSearch = {
  tab?: ProfileTab
}

const isProfileTab = (value: unknown): value is ProfileTab => PROFILE_TABS.some((tab) => tab === value)

/** The tab in the address, ignoring anything that isn't one of ours. The key is always returned: the router lays the parent route's raw search under this route's, so a dropped key would let a bad value show through. */
export const validateProfileSearch = (search: Record<string, unknown>): ProfileSearch => ({ tab: isProfileTab(search.tab) && search.tab !== 'details' ? search.tab : undefined })

/** The address search for a tab: nothing for the first, so its link stays clean */
export const toProfileSearch = (tab: ProfileTab): ProfileSearch => (tab === 'details' ? {} : { tab })
