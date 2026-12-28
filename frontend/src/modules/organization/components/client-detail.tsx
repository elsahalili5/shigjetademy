import { HEADER_BELL_CLASS, HEADER_GRID_CLASS, HEADER_SUBTITLE_CLASS, HEADER_TITLE_CLASS } from '#/components/DashboardPageHeader'
import { useState } from 'react'
import { AlertCircle, ArrowLeft, Mail, RotateCw } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { ClientOrganizationDetail } from '@shigjetademy/shared/organization'
import { isApiError } from '#/api/client'
import { UserAvatar } from '#/components/UserAvatar'
import { showErrorToast } from '#/lib/error-toast'
import { useFormatDate } from '#/lib/use-format-date'
import { initials } from '#/lib/initials'
import { ROLE_LABELS } from '#/modules/auth/utils/role-labels'
import { useClient } from '../hooks/use-client'
import { useUpdateClientStatus } from '../hooks/use-update-client-status'
import { currencyNames, regionNames } from '../utils/format'
import { ORGANIZATION_SECTOR_LABELS, ORGANIZATION_TYPE_LABELS } from '../utils/labels'
import { ClientSectorControl } from './client-sector-control'
import { ClientStatusChip } from './client-status-chip'
import { MessageOwnerDialog } from './message-owner-dialog'
import { NotificationBell } from '#/modules/notifications/components/notification-bell'
import { useMessages } from '#/lib/i18n'
import { clientDetailMessages } from './client-detail.messages'
import { LanguageSwitch } from '#/components/LanguageSwitch'

// A malformed id is refused with 400; to the admin it is as missing as an unknown one
const NOT_FOUND_STATUSES = [400, 404]

interface ClientDetailProps {
  organizationId: string
}

export function ClientDetail({ organizationId }: ClientDetailProps) {
  const client = useClient(organizationId)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <ClientDetailBody query={client} />
    </div>
  )
}

/** The way back to the client list, shown under the title */
function BackToClientsLink() {
  const m = useMessages(clientDetailMessages)
  return (
    <Link to="/dashboard/$module" params={{ module: 'clients' }} className="button button--ghost min-h-11 px-4 text-base print:hidden">
      <ArrowLeft size={17} strokeWidth={2.2} aria-hidden="true" />
      {m.allClients}
    </Link>
  )
}

interface ClientDetailBodyProps {
  query: ReturnType<typeof useClient>
}

function ClientDetailBody({ query }: ClientDetailBodyProps) {
  const m = useMessages(clientDetailMessages)
  if (query.isPending) {
    return <ClientDetailSkeleton />
  }

  if (query.isError) {
    const isNotFound = isApiError(query.error) && NOT_FOUND_STATUSES.includes(query.error.response?.status ?? 0)
    return (
      <div className="grid justify-items-center gap-3 px-8 py-20 text-center" role="alert">
        <AlertCircle className="text-coral-deep" size={28} strokeWidth={1.8} aria-hidden="true" />
        <p className="font-semibold">{isNotFound ? m.clientNotFound : m.weCouldnTLoad}</p>
        {isNotFound ? null : (
          <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={() => void query.refetch()}>
            <RotateCw size={16} strokeWidth={2} aria-hidden="true" />
            {m.tryAgain}
          </button>
        )}
        <BackToClientsLink />
      </div>
    )
  }

  return <ClientProfile client={query.data} />
}

interface ClientProfileProps {
  client: ClientOrganizationDetail
}

function ClientProfile({ client }: ClientProfileProps) {
  const m = useMessages(clientDetailMessages)
  const formatDate = useFormatDate()
  const owner = client.members.find((member) => member.role === 'OWNER')

  return (
    <>
      <header className="bg-linear-to-b from-green-wash to-white px-[clamp(20px,3.4vw,44px)] pt-5 pb-6">
        <div className={HEADER_GRID_CLASS}>
          <span className="row-start-1 grid size-10 flex-none place-items-center self-center rounded-xl bg-kraft-wash font-display text-base font-bold text-kraft-ink" aria-hidden="true">
            {initials(client.name)}
          </span>
          <h1 className={HEADER_TITLE_CLASS}>{client.name}</h1>
          <div className={HEADER_BELL_CLASS}>
            <LanguageSwitch variant="header" />
            <NotificationBell />
          </div>
          <p className={`${HEADER_SUBTITLE_CLASS} flex flex-wrap items-center gap-2.5`}>
            {ORGANIZATION_TYPE_LABELS[client.type]} · {ORGANIZATION_SECTOR_LABELS[client.sector]} · {regionNames.of(client.country)}
            <ClientStatusChip status={client.status} />
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <BackToClientsLink />
          <StatusControl client={client} />
          {owner ? <MessageOwnerDialog organizationId={client.id} owner={{ name: `${owner.first_name} ${owner.last_name}`, email: owner.email }} /> : null}
        </div>
      </header>

      <div className="grid max-w-[980px] gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <dl className="grid grid-cols-4 gap-3 rounded-card border border-rule p-5 max-[900px]:grid-cols-2">
          <Fact label={m.joined} value={formatDate(client.created_at)} />
          <Fact label={m.currency} value={`${client.currency} · ${currencyNames.of(client.currency) ?? ''}`} />
          <Fact label={m.size} value={client.size ?? m.notGiven} />
          <Fact label={m.members} value={String(client.members.length)} />
        </dl>

        <ClientSectorControl client={client} />

        <section className="rounded-card border border-rule p-5" aria-labelledby="members-title">
          <h2 id="members-title" className="mb-3 text-[1.2rem] font-[650]">
            {m.members}
          </h2>
          <ul className="grid">
            {client.members.map((member) => (
              <li key={member.membership_id} className="flex items-center gap-3 border-b border-rule py-3 last:border-b-0">
                <UserAvatar
                  name={`${member.first_name} ${member.last_name}`}
                  avatarUrl={member.avatar_url}
                  className="grid size-10 flex-none place-items-center rounded-full bg-green-wash text-[0.9rem] font-bold text-green-deep"
                />
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate font-semibold">
                    {member.first_name} {member.last_name}
                  </span>
                  <span className="truncate text-[0.87rem] text-ink-3">{member.email}</span>
                </span>
                <span className="chip chip--navy">{ROLE_LABELS[member.role]}</span>
                <span className="tabular w-[7.5rem] text-right text-[0.9rem] text-ink-3 max-[700px]:hidden">{m.joinedOn(formatDate(member.joined_at))}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-card border border-rule p-5" aria-labelledby="invitations-title">
          <h2 id="invitations-title" className="mb-3 text-[1.2rem] font-[650]">
            {m.pendingInvitations}
          </h2>
          {client.pending_invitations.length > 0 ? (
            <ul className="grid">
              {client.pending_invitations.map((invitation) => (
                <li key={invitation.id} className="flex items-center gap-3 border-b border-rule py-3 last:border-b-0">
                  <Mail className="flex-none text-ink-3" size={18} strokeWidth={1.8} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{invitation.email}</span>
                  <span className="chip chip--kraft">{ROLE_LABELS[invitation.role]}</span>
                  <span className="tabular text-[0.9rem] text-ink-3 max-[700px]:hidden">{m.expires(formatDate(invitation.expires_at))}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.95rem] text-ink-3">{m.noOpenInvitations}</p>
          )}
        </section>
      </div>
    </>
  )
}

interface FactProps {
  label: string
  value: string
}

function Fact({ label, value }: FactProps) {
  return (
    <div>
      <dt className="text-[0.87rem] font-semibold text-ink-3">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  )
}

interface StatusControlProps {
  client: ClientOrganizationDetail
}

function StatusControl({ client }: StatusControlProps) {
  const m = useMessages(clientDetailMessages)
  const updateStatus = useUpdateClientStatus()
  const [isConfirming, setIsConfirming] = useState(false)

  const handleSuspend = () => {
    updateStatus.mutate({ organizationId: client.id, status: 'SUSPENDED' }, { onSuccess: () => setIsConfirming(false), onError: showErrorToast })
  }

  const handleOpenConfirm = () => {
    setIsConfirming(true)
  }

  const handleCancel = () => {
    setIsConfirming(false)
  }

  const handleReactivate = () => {
    updateStatus.mutate({ organizationId: client.id, status: 'ACTIVE' }, { onError: showErrorToast })
  }


  if (client.status === 'DEACTIVATED') {
    return <p className="max-w-[28ch] text-[0.95rem] text-ink-3">{m.theOwnerDeactivatedThis}</p>
  }

  if (client.status === 'SUSPENDED') {
    return (
      <div className="grid gap-2">
        <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={handleReactivate} disabled={updateStatus.isPending}>
          {updateStatus.isPending ? m.reactivating : m.reactivate}
        </button>
      </div>
    )
  }

  if (client.sector === 'PUBLIC') {
    return <p className="max-w-[30ch] text-[0.95rem] text-ink-3">{m.publicSchoolsCanT}</p>
  }

  if (isConfirming) {
    return (
      <div className="grid max-w-[34ch] gap-3 rounded-card border border-coral-wash bg-white p-4" role="group" aria-label={m.confirmSuspension}>
        <p className="text-[0.95rem]">
          {m.suspendStart} <strong>{client.name}</strong>{m.suspendEnd}
        </p>
        <div className="flex gap-2">
          <button type="button" className="button min-h-10 bg-coral-deep px-4 text-base text-white" onClick={handleSuspend} disabled={updateStatus.isPending}>
            {updateStatus.isPending ? m.suspending : m.suspend}
          </button>
          <button type="button" className="button button--ghost min-h-10 px-4 text-base" onClick={handleCancel} disabled={updateStatus.isPending}>
            {m.cancel}
          </button>
        </div>
      </div>
    )
  }

  return (
    <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={handleOpenConfirm}>
      {m.suspendClient}
    </button>
  )
}

function ClientDetailSkeleton() {
  const m = useMessages(clientDetailMessages)
  return (
    <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pt-5" aria-busy="true" aria-label={m.loadingClient}>
      <div className="flex items-center gap-4">
        <span className="size-14 animate-pulse rounded-2xl bg-mist" />
        <span className="grid gap-2">
          <span className="h-7 w-64 animate-pulse rounded bg-mist" />
          <span className="h-4 w-40 animate-pulse rounded bg-mist" />
        </span>
      </div>
      <div className="h-[88px] max-w-[980px] animate-pulse rounded-card bg-mist" />
      <div className="h-[260px] max-w-[980px] animate-pulse rounded-card bg-mist" />
    </div>
  )
}
