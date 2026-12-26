import { useId, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import type { OrganizationLocation } from '@shigjetademy/shared/location'
import type { OrganizationRoom } from '@shigjetademy/shared/rooms'
import { LoadError } from '#/components/LoadError'
import { useLocationRooms } from '../hooks/use-location-rooms'
import { useRemoveRoom } from '../hooks/use-remove-room'
import { RoomDialog } from './room-dialog'
import type { RoomDialogMode } from './room-dialog'
import { RoomList } from './room-list'
import { RowAction, RowActions } from './row-actions'
import { SkeletonRows } from './skeleton-rows'
import { useMessages } from '#/lib/i18n'
import { locationListMessages } from './location-list.messages'

export type RemoveLocationInput = {
  location: OrganizationLocation
  newMainId?: string
}

interface LocationListProps {
  organizationId: string
  status: 'pending' | 'error' | 'success'
  locations?: OrganizationLocation[]
  isOwner: boolean
  onRetry: () => void
  onEdit: (location: OrganizationLocation) => void
  onRemove: (input: RemoveLocationInput) => void
  onRoomSaved: (saved: OrganizationRoom) => void
  onRoomRemoved: (room: OrganizationRoom) => void
}

export function LocationList({ organizationId, status, locations, isOwner, onRetry, onEdit, onRemove, onRoomSaved, onRoomRemoved }: LocationListProps) {
  const m = useMessages(locationListMessages)
  if (status === 'error') return <LoadError what="locations" onRetry={onRetry} />
  if (!locations) return <SkeletonRows />

  if (locations.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 px-5 py-10 text-center">
        <MapPin className="text-ink-3" size={24} strokeWidth={1.7} aria-hidden="true" />
        <p className="font-semibold">{m.noLocationsYet}</p>
        <p className="text-ink-2">{isOwner ? m.addYourCampusesOr : m.theOwnerHasnT}</p>
      </div>
    )
  }

  return (
    <ul>
      {locations.map((location) => (
        <LocationRow
          key={location.id}
          organizationId={organizationId}
          location={location}
          otherLocations={locations.filter((other) => other.id !== location.id)}
          isOwner={isOwner}
          onEdit={onEdit}
          onRemove={onRemove}
          onRoomSaved={onRoomSaved}
          onRoomRemoved={onRoomRemoved}
        />
      ))}
    </ul>
  )
}

interface LocationRowProps {
  organizationId: string
  location: OrganizationLocation
  otherLocations: OrganizationLocation[]
  isOwner: boolean
  onEdit: (location: OrganizationLocation) => void
  onRemove: (input: RemoveLocationInput) => void
  onRoomSaved: (saved: OrganizationRoom) => void
  onRoomRemoved: (room: OrganizationRoom) => void
}

function LocationRow({ organizationId, location, otherLocations, isOwner, onEdit, onRemove, onRoomSaved, onRoomRemoved }: LocationRowProps) {
  const m = useMessages(locationListMessages)
  const place = [location.address, location.city].filter(Boolean).join(', ')
  const details = [place, location.phone].filter(Boolean).join(' · ')

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-rule px-5 py-4 last:border-b-0">
      <span className="grid size-10 flex-none place-items-center rounded-[10px] bg-green-wash text-green-deep" aria-hidden="true">
        <MapPin size={18} strokeWidth={1.8} />
      </span>
      <span className="grid min-w-[200px] flex-1 gap-0.5 leading-tight">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{location.name}</span>
          {location.is_main ? <span className="chip chip--green">{m.mainLocation}</span> : null}
        </span>
        <span className="text-[0.88rem] text-ink-3">{details || m.noAddressAdded}</span>
      </span>
      {isOwner ? <LocationActions location={location} otherLocations={otherLocations} onEdit={onEdit} onRemove={onRemove} /> : null}
      <LocationRoomsSection organizationId={organizationId} locationId={location.id} isOwner={isOwner} onRoomSaved={onRoomSaved} onRoomRemoved={onRoomRemoved} />
    </li>
  )
}

interface LocationRoomsSectionProps {
  organizationId: string
  locationId: string
  isOwner: boolean
  onRoomSaved: (saved: OrganizationRoom) => void
  onRoomRemoved: (room: OrganizationRoom) => void
}

/** One location's rooms: its own list, add, edit and remove */
function LocationRoomsSection({ organizationId, locationId, isOwner, onRoomSaved, onRoomRemoved }: LocationRoomsSectionProps) {
  const roomDialogRef = useRef<HTMLDialogElement>(null)
  const rooms = useLocationRooms({ organizationId, locationId })
  const removeRoom = useRemoveRoom()
  const [roomDialogMode, setRoomDialogMode] = useState<RoomDialogMode>({ kind: 'add' })

  const handleAddRoom = () => {
    setRoomDialogMode({ kind: 'add' })
    roomDialogRef.current?.showModal()
  }

  const handleEditRoom = (room: OrganizationRoom) => {
    setRoomDialogMode({ kind: 'edit', room })
    roomDialogRef.current?.showModal()
  }

  const handleRemoveRoom = (room: OrganizationRoom) => {
    removeRoom.mutate({ organizationId, locationId, roomId: room.id }, { onSuccess: () => onRoomRemoved(room) })
  }

  return (
    <>
      <RoomList
        status={rooms.status}
        rooms={rooms.data}
        isOwner={isOwner}
        onRetry={() => void rooms.refetch()}
        onAdd={handleAddRoom}
        onEdit={handleEditRoom}
        onRemove={handleRemoveRoom}
      />
      {isOwner ? <RoomDialog dialogRef={roomDialogRef} organizationId={organizationId} locationId={locationId} mode={roomDialogMode} onSaved={onRoomSaved} /> : null}
    </>
  )
}

type LocationActionsProps = Pick<LocationRowProps, 'location' | 'otherLocations' | 'onEdit' | 'onRemove'>

/** Edit and remove; removing asks once, and removing the main location first asks which one takes over */
function LocationActions({ location, otherLocations, onEdit, onRemove }: LocationActionsProps) {
  const m = useMessages(locationListMessages)
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false)

  if (!isConfirmingRemove) {
    return <RowActions onEdit={() => onEdit(location)} onRemove={() => setIsConfirmingRemove(true)} />
  }
  if (location.is_main && otherLocations.length > 0) {
    return <ChooseNewMain location={location} otherLocations={otherLocations} onRemove={onRemove} onKeep={() => setIsConfirmingRemove(false)} />
  }
  return (
    <span className="flex flex-wrap items-center gap-2" role="group" aria-label={m.removeName({ name: location.name })}>
      <span className="text-[0.93rem] text-ink-2">{m.itsDepartmentsStayWithout}</span>
      <RowAction label={m.remove} tone="confirm" onClick={() => onRemove({ location })} />
      <RowAction label={m.keep} tone="ghost" onClick={() => setIsConfirmingRemove(false)} />
    </span>
  )
}

interface ChooseNewMainProps {
  location: OrganizationLocation
  otherLocations: OrganizationLocation[]
  onRemove: (input: RemoveLocationInput) => void
  onKeep: () => void
}

function ChooseNewMain({ location, otherLocations, onRemove, onKeep }: ChooseNewMainProps) {
  const m = useMessages(locationListMessages)
  const selectId = useId()
  const [newMainId, setNewMainId] = useState('')

  return (
    <span className="flex w-full flex-wrap items-center gap-2" role="group" aria-label={m.removeName({ name: location.name })}>
      <span className="text-[0.93rem] text-ink-2">{m.anotherLocationTakesOver}</span>
      <label className="visually-hidden" htmlFor={selectId}>
        {m.newMainLocation}
      </label>
      <select
        id={selectId}
        className="min-h-9 rounded-lg border border-rule-strong bg-white px-2.5 text-[0.95rem] focus:border-green-deep focus:outline-none"
        value={newMainId}
        onChange={(event) => setNewMainId(event.target.value)}
      >
        <option value="">{m.chooseALocation}</option>
        {otherLocations.map((other) => (
          <option key={other.id} value={other.id}>
            {other.name}
          </option>
        ))}
      </select>
      <RowAction label={m.remove} tone="confirm" isDisabled={!newMainId} onClick={() => onRemove({ location, newMainId })} />
      <RowAction label={m.keep} tone="ghost" onClick={onKeep} />
    </span>
  )
}
