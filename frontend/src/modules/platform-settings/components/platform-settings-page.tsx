import { SlidersHorizontal } from 'lucide-react'
import type { PlatformSettings } from '@shigjetademy/shared/platform-settings'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { LoadError } from '#/components/LoadError'
import { usePlatformSettings } from '../hooks/use-platform-settings'
import { PlatformSettingsForm } from './platform-settings-form'
import { useMessages } from '#/lib/i18n'
import { platformSettingsPageMessages } from './platform-settings-page.messages'

const SKELETON_ROWS = 3

/** The platform admin's settings for the whole platform: its name and logo, maintenance mode and new organizations' defaults */
export function PlatformSettingsPage() {
  const m = useMessages(platformSettingsPageMessages)
  const settings = usePlatformSettings()
  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={SlidersHorizontal} title={m.platformSettings} subtitle={m.nameLogoMaintenanceMode} />
      <div className="grid max-w-[1040px] gap-6 px-[clamp(20px,3.4vw,44px)] pb-10">
        <SettingsContent status={settings.status} settings={settings.data} onRetry={() => void settings.refetch()} />
      </div>
    </div>
  )
}

interface SettingsContentProps {
  status: 'pending' | 'error' | 'success'
  settings?: PlatformSettings
  onRetry: () => void
}

function SettingsContent({ status, settings, onRetry }: SettingsContentProps) {
  const m = useMessages(platformSettingsPageMessages)
  if (status === 'error') return <LoadError what={m.platformSettings2} onRetry={onRetry} />
  if (!settings) return <SettingsSkeleton />
  return <PlatformSettingsForm settings={settings} />
}

function SettingsSkeleton() {
  const m = useMessages(platformSettingsPageMessages)
  return (
    <div className="grid gap-4 rounded-card border border-rule px-5 py-5" aria-busy="true" aria-label={m.loading}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <span key={index} className="grid gap-2" aria-hidden="true">
          <span className="h-3.5 w-32 animate-pulse rounded bg-mist" />
          <span className="h-[50px] w-full animate-pulse rounded-xl bg-mist" />
        </span>
      ))}
    </div>
  )
}
