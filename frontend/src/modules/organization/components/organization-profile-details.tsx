import type { OrganizationProfile } from '@shigjetademy/shared/organization'
import { SectionCard } from '#/components/SectionCard'
import { currencyNames, regionNames } from '../utils/format'
import { ORGANIZATION_SECTOR_LABELS, ORGANIZATION_TYPE_LABELS } from '../utils/labels'
import { useMessages } from '#/lib/i18n'
import { organizationProfileDetailsMessages } from './organization-profile-details.messages'

interface OrganizationProfileDetailsProps {
  profile: OrganizationProfile
}

/** The profile as text, for school admins who may read but not change it */
export function OrganizationProfileDetails({ profile }: OrganizationProfileDetailsProps) {
  const m = useMessages(organizationProfileDetailsMessages)
  const details = [
    { label: m.organizationName, value: profile.name },
    { label: m.type, value: ORGANIZATION_TYPE_LABELS[profile.type] },
    { label: m.publicOrPrivate, value: ORGANIZATION_SECTOR_LABELS[profile.sector] },
    { label: m.country, value: regionNames.of(profile.country) ?? profile.country },
    { label: m.currency, value: `${profile.currency} · ${currencyNames.of(profile.currency) ?? ''}` },
    { label: m.students, value: profile.size },
    { label: m.email, value: profile.email },
    { label: m.phone, value: profile.phone },
    { label: m.website, value: profile.website },
  ]

  return (
    <SectionCard title={m.details}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 py-5 max-[640px]:grid-cols-1">
        {details.map((detail) => (
          <div key={detail.label} className="grid min-w-0 gap-1">
            <dt className="text-[0.93rem] text-ink-3">{detail.label}</dt>
            <dd className="break-words">{detail.value ?? <span className="text-ink-3">{m.notAdded}</span>}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  )
}
