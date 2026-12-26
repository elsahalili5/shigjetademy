import { Link } from '@tanstack/react-router'
import type { AuthUser } from '@shigjetademy/shared/auth'
import { OrganizationMark } from '#/modules/organization/components/organization-mark'
import { AvatarUploadControl } from './avatar-upload-control'
import { ChangePasswordForm } from './change-password-form'
import { ProfileDetailsForm } from './profile-details-form'
import { useActiveMembership } from '../hooks/use-active-membership'
import { isPlatformAdmin } from '../utils/session-user'
import { ROLE_LABELS } from '../utils/role-labels'
import { PROFILE_TABS, PROFILE_TAB_LABELS, toProfileSearch } from '../utils/profile-tabs'
import type { ProfileTab } from '../utils/profile-tabs'
import { useMessages } from '#/lib/i18n'
import { profilePageMessages } from './profile-page.messages'

interface ProfilePageProps {
  user: AuthUser
  tab: ProfileTab
}

const SECTION_CLASS = 'rounded-card border border-rule p-[clamp(20px,2.4vw,28px)]'

/** The signed-in user's own account, one part at a time: their details, their password and the organizations they belong to, under their photo and name. */
export function ProfilePage({ user, tab }: ProfilePageProps) {
  const m = useMessages(profilePageMessages)
  const membership = useActiveMembership()
  const roleLabel = membership ? ROLE_LABELS[membership.role] : isPlatformAdmin(user) ? m.platformAdmin : null
  const name = `${user.first_name} ${user.last_name}`
  // Someone in no organization, like a new platform admin, has nothing to list
  const tabs = PROFILE_TABS.filter((item) => item !== 'organizations' || user.memberships.length > 0)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <div className="bg-linear-to-b from-green-wash to-white px-[clamp(20px,3.4vw,44px)] pt-6 pb-16" aria-hidden="true" />

      <div className="-mt-12 grid max-w-[760px] gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <div className="flex flex-wrap items-end gap-4">
          <AvatarUploadControl user={user} />
          <div className="grid gap-1.5 pb-1">
            <h1 className="font-display text-[clamp(1.7rem,2.6vw,2.3rem)] leading-[1.05] font-[680] tracking-[-0.03em]">{name}</h1>
            <p className="flex flex-wrap items-center gap-2 text-ink-2">
              {roleLabel ? <span className="chip chip--navy">{roleLabel}</span> : null}
              {user.email}
            </p>
          </div>
        </div>

        <nav aria-label={m.profileSections} className="flex flex-wrap gap-1 border-b border-rule">
          {tabs.map((item) => (
            <Link
              key={item}
              to="/dashboard/profile"
              search={toProfileSearch(item)}
              // The first tab's address is part of every other's, so only an exact match counts as the open one
              activeOptions={{ exact: true, includeSearch: true }}
              aria-current={item === tab ? 'page' : undefined}
              className="-mb-px min-h-11 border-b-2 border-transparent px-3.5 py-2.5 font-semibold text-ink-2 no-underline transition-colors duration-150 hover:text-ink aria-[current=page]:border-green-deep aria-[current=page]:text-ink"
            >
              {PROFILE_TAB_LABELS[item]}
            </Link>
          ))}
        </nav>

        <ProfileTabContent user={user} tab={tab} />
      </div>
    </div>
  )
}

interface ProfileTabContentProps {
  user: AuthUser
  tab: ProfileTab
}

function ProfileTabContent({ user, tab }: ProfileTabContentProps) {
  const m = useMessages(profilePageMessages)
  switch (tab) {
    case 'details':
      return (
        <section className={SECTION_CLASS} aria-labelledby="profile-details-title">
          <h2 id="profile-details-title" className="mb-5 text-[1.2rem] font-[650]">
            {m.personalDetails}
          </h2>
          <ProfileDetailsForm user={user} />
        </section>
      )
    case 'password':
      return (
        <section className={SECTION_CLASS} aria-labelledby="change-password-title">
          <h2 id="change-password-title" className="mb-1 text-[1.2rem] font-[650]">
            {m.changePassword}
          </h2>
          <p className="mb-5 text-[0.95rem] text-ink-3">{m.changingItLogsYou}</p>
          <ChangePasswordForm />
        </section>
      )
    case 'organizations':
      return <OrganizationsList user={user} />
    default: {
      const unhandled: never = tab
      return unhandled
    }
  }
}

interface OrganizationsListProps {
  user: AuthUser
}

function OrganizationsList({ user }: OrganizationsListProps) {
  const m = useMessages(profilePageMessages)
  if (user.memberships.length === 0) return <p className={`${SECTION_CLASS} text-ink-2`}>{m.youArenTA}</p>
  return (
    <section className="rounded-card border border-rule" aria-labelledby="memberships-title">
      <h2 id="memberships-title" className="px-5 pt-5 pb-3 text-[1.2rem] font-[650]">
        {m.yourOrganizations}
      </h2>
      <ul className="grid">
        {user.memberships.map((membership) => (
          <li key={membership.id} className="flex items-center gap-3 border-t border-rule px-5 py-3">
            <OrganizationMark name={membership.organization.name} />
            <span className="min-w-0 flex-1 truncate font-semibold">{membership.organization.name}</span>
            <span className="chip chip--navy">{ROLE_LABELS[membership.role]}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
