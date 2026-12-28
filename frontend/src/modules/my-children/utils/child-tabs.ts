import { localized } from '#/lib/i18n'
export const CHILD_TABS = ['overview', 'timetable', 'assignments', 'tests', 'progress', 'materials', 'payments', 'certificates'] as const

export type ChildTab = (typeof CHILD_TABS)[number]

export const CHILD_TAB_LABELS = localized({
  en: {
    overview: 'Overview',
    timetable: 'Lessons',
    assignments: 'Assignments',
    tests: 'Tests',
    progress: 'Progress',
    materials: 'Materials',
    payments: 'Payments',
    certificates: 'Certificates',
  } satisfies Record<ChildTab, string>,
  sq: {
    overview: "Përmbledhje",
    timetable: "Orët",
    assignments: "Detyrat",
    tests: "Testet",
    progress: "Përparimi",
    materials: "Materialet",
    payments: "Pagesat",
    certificates: "Certifikatat",
  },
})

/** What a child's page keeps in the address: the tab, left out for the overview */
export type ChildSearch = {
  tab?: ChildTab
}

const isChildTab = (value: unknown): value is ChildTab => CHILD_TABS.some((tab) => tab === value)

/** The tab in the address, ignoring anything that isn't one of ours. The key is always returned: the router lays the parent route's raw search under this route's, so a dropped key would let a bad value show through. */
export const validateChildSearch = (search: Record<string, unknown>): ChildSearch => ({ tab: isChildTab(search.tab) && search.tab !== 'overview' ? search.tab : undefined })

/** The address search for a tab: nothing for the overview, so its link stays clean */
export const toChildSearch = (tab: ChildTab): ChildSearch => (tab === 'overview' ? {} : { tab })
