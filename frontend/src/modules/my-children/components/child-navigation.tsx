import { Link } from '@tanstack/react-router'
import { useMyChildren } from '../hooks/use-my-children'
import { CHILD_TABS, CHILD_TAB_LABELS, toChildSearch } from '../utils/child-tabs'
import type { ChildTab } from '../utils/child-tabs'
import { useMessages } from '#/lib/i18n'
import { childNavigationMessages } from './child-navigation.messages'

interface ChildNavigationProps {
  organizationId: string
  studentId: string
  tab: ChildTab
}

/** Which child, and which part of their learning: switching child keeps the tab, so siblings compare side by side */
export function ChildNavigation({ organizationId, studentId, tab }: ChildNavigationProps) {
  const m = useMessages(childNavigationMessages)
  return (
    <div className="grid gap-3">
      <ChildSwitcher organizationId={organizationId} studentId={studentId} tab={tab} />
      <nav aria-label={m.childSections} className="flex flex-wrap gap-1 border-b border-rule">
        {CHILD_TABS.map((item) => (
          <Link
            key={item}
            to="/dashboard/my-children/$studentId"
            params={{ studentId }}
            search={toChildSearch(item)}
            // The overview's address is a part of every tab's, so only an exact match counts as the open one
            activeOptions={{ exact: true, includeSearch: true }}
            aria-current={item === tab ? 'page' : undefined}
            className="-mb-px min-h-11 border-b-2 border-transparent px-3.5 py-2.5 font-semibold text-ink-2 no-underline transition-colors duration-150 hover:text-ink aria-[current=page]:border-green-deep aria-[current=page]:text-ink"
          >
            {CHILD_TAB_LABELS[item]}
          </Link>
        ))}
      </nav>
    </div>
  )
}

interface ChildSwitcherProps {
  organizationId: string
  studentId: string
  tab: ChildTab
}

/** Links to each of the guardian's children, so switching never goes through the list; only shown with more than one child */
function ChildSwitcher({ organizationId, studentId, tab }: ChildSwitcherProps) {
  const m = useMessages(childNavigationMessages)
  const children = useMyChildren(organizationId)
  if (!children.data || children.data.length < 2) return null
  return (
    <nav aria-label={m.switchChild} className="flex flex-wrap gap-2">
      {children.data.map((child) => (
        <Link
          key={child.id}
          to="/dashboard/my-children/$studentId"
          params={{ studentId: child.id }}
          search={toChildSearch(tab)}
          aria-current={child.id === studentId ? 'page' : undefined}
          className="chip chip--navy no-underline aria-[current=page]:ring-2 aria-[current=page]:ring-green-deep"
        >
          {child.first_name} {child.last_name}
        </Link>
      ))}
    </nav>
  )
}
