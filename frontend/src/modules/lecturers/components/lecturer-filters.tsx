import { useId } from 'react'
import type { OrganizationDepartment, OrganizationLocation } from '@shigjetademy/shared/location'
import { SelectField } from '#/components/SelectField'
import { useMessages } from '#/lib/i18n'
import { lecturerFiltersMessages } from './lecturer-filters.messages'

/** The chosen location, department and subject; '' for any */
export type LecturerPlaceFilters = {
  locationId: string
  departmentId: string
  subject: string
}

interface LecturerFiltersProps {
  filters: LecturerPlaceFilters
  locations: OrganizationLocation[]
  departments: OrganizationDepartment[]
  subjects: string[]
  onChange: (filters: LecturerPlaceFilters) => void
}

/** Narrows the list to who teaches at a location, in a department or a subject */
export function LecturerFilters({ filters, locations, departments, subjects, onChange }: LecturerFiltersProps) {
  const m = useMessages(lecturerFiltersMessages)
  const ids = { location: useId(), department: useId(), subject: useId() }
  return (
    <div className="grid grid-cols-3 gap-3 max-[760px]:grid-cols-1" role="group" aria-label={m.filters}>
      <SelectField id={ids.location} label={m.location} value={filters.locationId} onChange={(event) => onChange({ ...filters, locationId: event.target.value })}>
        <option value="">{m.allLocations}</option>
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))}
      </SelectField>
      <SelectField id={ids.department} label={m.department} value={filters.departmentId} onChange={(event) => onChange({ ...filters, departmentId: event.target.value })}>
        <option value="">{m.allDepartments}</option>
        {departments.map((department) => (
          <option key={department.id} value={department.id}>
            {department.name}
          </option>
        ))}
      </SelectField>
      <SelectField id={ids.subject} label={m.subject} value={filters.subject} onChange={(event) => onChange({ ...filters, subject: event.target.value })}>
        <option value="">{m.allSubjects}</option>
        {subjects.map((subject) => (
          <option key={subject} value={subject}>
            {subject}
          </option>
        ))}
      </SelectField>
    </div>
  )
}
