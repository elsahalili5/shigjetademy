import { useState } from 'react'
import type { ClientOrganizationDetail } from '@shigjetademy/shared/organization'
import { showErrorToast } from '#/lib/error-toast'
import { useUpdateClientSector } from '../hooks/use-update-client-sector'
import { ORGANIZATION_SECTOR_HINTS, ORGANIZATION_SECTOR_LABELS } from '../utils/labels'
import { useMessages } from '#/lib/i18n'
import { clientSectorControlMessages } from './client-sector-control.messages'

interface ClientSectorControlProps {
  client: ClientOrganizationDetail
}

/** The client's public or private, which only the platform admin changes, after saying what the change does */
export function ClientSectorControl({ client }: ClientSectorControlProps) {
  const m = useMessages(clientSectorControlMessages)
  const updateSector = useUpdateClientSector()
  const [isConfirming, setIsConfirming] = useState(false)
  const isPublic = client.sector === 'PUBLIC'
  const next = isPublic ? 'PRIVATE' : 'PUBLIC'

  const handleConfirm = () => {
    updateSector.mutate({ organizationId: client.id, sector: next }, { onSuccess: () => setIsConfirming(false), onError: showErrorToast })
  }

  return (
    <section className="grid gap-3 rounded-card border border-rule p-5" aria-labelledby="sector-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="sector-title" className="text-[1.2rem] font-[650]">
            {m.publicOrPrivate}: {ORGANIZATION_SECTOR_LABELS[client.sector]}
          </h2>
          <p className="text-[0.95rem] text-ink-2">
            {ORGANIZATION_SECTOR_HINTS[client.sector]} {m.onlyYou}
          </p>
        </div>
        {isConfirming ? null : (
          <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={() => setIsConfirming(true)}>
            {isPublic ? m.makePrivate : m.makePublic}
          </button>
        )}
      </div>
      {isConfirming ? (
        <div className="grid gap-3 rounded-xl bg-mist p-4" role="group" aria-label={m.confirmTitle}>
          <p className="text-[0.95rem]">{isPublic ? m.toPrivate : m.toPublic}</p>
          <div className="flex gap-2">
            <button type="button" className="button button--primary min-h-10 px-4 text-base" onClick={handleConfirm} disabled={updateSector.isPending}>
              {updateSector.isPending ? m.saving : isPublic ? m.makePrivate : m.makePublic}
            </button>
            <button type="button" className="button button--ghost min-h-10 px-4 text-base" onClick={() => setIsConfirming(false)} disabled={updateSector.isPending}>
              {m.cancel}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
