import { useId, useState } from 'react'
import { Search, Users } from 'lucide-react'
import type { RosterEntry } from '@shigjetademy/shared/student-roster'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { GroupFilterSelect } from '#/components/GroupFilterSelect'
import { SkeletonRows } from '#/components/SkeletonRows'
import type { UseQueryResult } from '@tanstack/react-query'
import { useStudentRoster } from '../hooks/use-student-roster'
import { filterRoster, filterRosterByGroup, getRosterGroups } from '../utils/filter-roster'
import { StudentRosterTable } from './student-roster-table'
import { useMessages, localized } from '#/lib/i18n'
import { studentRosterPageMessages } from './student-roster-page.messages'

interface StudentRosterPageProps {
  organizationId: string
}

const ROSTER_COPY = localized({
  en: {
    subtitle: 'Your students, in the groups you currently teach.',
    count: ({ students, groups }: { students: number; groups: number }) => `${students} student${students === 1 ? '' : 's'} across ${groups} group${groups === 1 ? '' : 's'}.`,
  },
  sq: {
    subtitle: 'Nxënësit tuaj, në grupet ku jepni mësim tani.',
    count: ({ students, groups }: { students: number; groups: number }) => `${students} nxënës në ${groups} ${groups === 1 ? 'grup' : 'grupe'}.`,
  },
})

/** "14 students across 3 groups.", read once the roster has loaded */
const rosterSubtitle = (entries: RosterEntry[]) => {
  if (entries.length === 0) return ROSTER_COPY.subtitle
  const students = new Set(entries.map((entry) => entry.student_id)).size
  const groups = new Set(entries.map((entry) => entry.group.id)).size
  return ROSTER_COPY.count({ students, groups })
}

/** A lecturer's students, one row per student per group, in the groups they currently teach */
export function StudentRosterPage({ organizationId }: StudentRosterPageProps) {
  const m = useMessages(studentRosterPageMessages)
  const roster = useStudentRoster(organizationId)
  const [search, setSearch] = useState('')
  const [groupId, setGroupId] = useState('')
  const searchId = useId()
  const groups = getRosterGroups(roster.data ?? [])
  // A group that left the roster, like one they no longer teach, falls back to all groups
  const pickedGroupId = groups.some((group) => group.id === groupId) ? groupId : ''

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Users} title={m.students} subtitle={roster.data ? rosterSubtitle(roster.data) : ROSTER_COPY.subtitle} />

      <div className="grid min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <SectionCard
          title={m.students}
          action={
            roster.data && roster.data.length > 0 ? (
              <div className="flex items-center gap-2 max-[560px]:flex-wrap">
                <GroupFilterSelect groups={groups.map(({ id, name }) => ({ id, label: name }))} value={pickedGroupId} onChange={setGroupId} />
                <div className="relative w-[min(100%,280px)] min-w-0">
                  <label htmlFor={searchId} className="visually-hidden">
                    {m.searchStudents}
                  </label>
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" size={17} strokeWidth={2} aria-hidden="true" />
                  <input
                    id={searchId}
                    type="search"
                    placeholder={m.nameEmailOrGroup}
                    className="min-h-10 w-full rounded-full border border-rule-strong bg-white pr-4 pl-10 text-[0.95rem] transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 hover:border-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
              </div>
            ) : null
          }
        >
          <StudentRosterContent roster={roster} search={search} groupId={pickedGroupId} />
        </SectionCard>
      </div>
    </div>
  )
}

interface StudentRosterContentProps {
  roster: UseQueryResult<RosterEntry[]>
  search: string
  groupId: string
}

function StudentRosterContent({ roster, search, groupId }: StudentRosterContentProps) {
  const m = useMessages(studentRosterPageMessages)
  if (roster.status === 'error') return <LoadError what="students" onRetry={() => void roster.refetch()} />
  if (!roster.data) return <SkeletonRows />
  if (roster.data.length === 0) return <EmptyMessage icon={Users} title={m.noStudentsYet} text={m.onceYouReTeaching} />

  const matches = filterRoster(filterRosterByGroup(roster.data, groupId), search)
  if (matches.length === 0) return <EmptyMessage icon={Search} title={m.noMatches} text={m.tryADifferentName} />
  return <StudentRosterTable entries={matches} />
}
