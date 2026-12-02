export const CHILD_TABS = ['overview', 'timetable', 'assignments', 'tests', 'progress', 'materials'] as const

export type ChildTab = (typeof CHILD_TABS)[number]

export const CHILD_TAB_LABELS = {
  overview: 'Overview',
  timetable: 'Lessons',
  assignments: 'Assignments',
  tests: 'Tests',
  progress: 'Progress',
  materials: 'Materials',
} as const satisfies Record<ChildTab, string>

/** What a child's page keeps in the address: the tab, left out for the overview */
export type ChildSearch = {
  tab?: ChildTab
}

const isChildTab = (value: unknown): value is ChildTab => CHILD_TABS.some((tab) => tab === value)

/** The tab in the address, ignoring anything that isn't one of ours */
export const validateChildSearch = (search: Record<string, unknown>): ChildSearch => (isChildTab(search.tab) && search.tab !== 'overview' ? { tab: search.tab } : {})

/** The address search for a tab: nothing for the overview, so its link stays clean */
export const toChildSearch = (tab: ChildTab): ChildSearch => (tab === 'overview' ? {} : { tab })
