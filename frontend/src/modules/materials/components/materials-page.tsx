import { useRef, useState } from 'react'
import { Archive, BookOpen } from 'lucide-react'
import type { MaterialSpace } from '@shigjetademy/shared/materials'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SelectField } from '#/components/SelectField'
import { SkeletonRows } from '#/components/SkeletonRows'
import { TableToolbar } from '#/components/TableToolbar'
import { getSpaceKey, getSpaceLabel } from '#/lib/space'
import { useMaterialSpaces } from '../hooks/use-material-spaces'
import { useMaterials } from '../hooks/use-materials'
import { getSectionNames } from '../utils/sections'
import { MaterialFormDialog } from './material-form-dialog'
import { MaterialList } from './material-list'
import { useMessages } from '#/lib/i18n'
import { materialsPageMessages } from './materials-page.messages'

interface MaterialsPageProps {
  organizationId: string
  organizationName: string
}

/** Files, links and notes shared with the member's groups and courses, one group or course at a time */
export function MaterialsPage({ organizationId, organizationName }: MaterialsPageProps) {
  const m = useMessages(materialsPageMessages)
  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={BookOpen} title={m.learningMaterials} subtitle={`${organizationName} · ${m.subtitle}`} />
      <MaterialsBrowser organizationId={organizationId} />
    </div>
  )
}

interface MaterialsBrowserProps {
  organizationId: string
}

/** The space picker and the chosen space's materials, without the page's header, so a guardian can read a child's materials under their own */
export function MaterialsBrowser({ organizationId }: MaterialsBrowserProps) {
  const spaces = useMaterialSpaces(organizationId)
  return <MaterialsBody organizationId={organizationId} status={spaces.status} spaces={spaces.data} onRetry={() => void spaces.refetch()} />
}

interface MaterialsBodyProps {
  organizationId: string
  status: 'pending' | 'error' | 'success'
  spaces?: MaterialSpace[]
  onRetry: () => void
}

function MaterialsBody({ organizationId, status, spaces, onRetry }: MaterialsBodyProps) {
  const m = useMessages(materialsPageMessages)
  if (status === 'error') return <LoadError what={m.groupsAndCourses} onRetry={onRetry} />
  if (!spaces) return <SkeletonRows />
  if (spaces.length === 0) return <EmptyMessage icon={BookOpen} title={m.youAreNotIn} text={m.materialsShowForThe} />
  return <SpaceMaterials organizationId={organizationId} spaces={spaces} />
}

interface SpaceMaterialsProps {
  organizationId: string
  spaces: MaterialSpace[]
}

/** The space picker and add button in one row, and the chosen space's materials under them */
function SpaceMaterials({ organizationId, spaces }: SpaceMaterialsProps) {
  const m = useMessages(materialsPageMessages)
  const [pickedKey, setPickedKey] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const space = spaces.find((item) => getSpaceKey(item) === pickedKey) ?? spaces[0]
  const materials = useMaterials({ organizationId, space })

  return (
    <>
      <div className="px-[clamp(20px,3.4vw,44px)] pb-5">
        <TableToolbar
          addLabel={m.addMaterial}
          onAdd={space.can_post ? () => dialogRef.current?.showModal() : undefined}
          search={
            <div className="w-[min(100%,320px)]">
              <SelectField id="material-space-picker" label={m.groupOrCourse} value={getSpaceKey(space)} onChange={(event) => setPickedKey(event.target.value)}>
                {spaces.map((item) => (
                  <option key={getSpaceKey(item)} value={getSpaceKey(item)}>
                    {item.is_archived ? `${getSpaceLabel(item)} (archived)` : getSpaceLabel(item)}
                  </option>
                ))}
              </SelectField>
            </div>
          }
        />
      </div>
      <div className="grid gap-4 px-[clamp(20px,3.4vw,44px)] pt-4 pb-10">
        {space.is_archived ? (
          <p className="flex items-center gap-2 rounded-xl bg-kraft-wash px-4 py-3 font-[550] text-kraft-ink">
            <Archive size={17} strokeWidth={2} aria-hidden="true" />
            {m.archived(space.kind)}
          </p>
        ) : null}
        <MaterialList organizationId={organizationId} status={materials.status} materials={materials.data} onRetry={() => void materials.refetch()} />
      </div>
      {space.can_post ? <MaterialFormDialog key={getSpaceKey(space)} dialogRef={dialogRef} organizationId={organizationId} space={space} sectionNames={getSectionNames(materials.data)} /> : null}
    </>
  )
}
