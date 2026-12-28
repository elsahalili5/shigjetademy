import { Award } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { IssuedCertificates } from './issued-certificates'
import { useMessages } from '#/lib/i18n'
import { issuedCertificatesMessages } from './issued-certificates.messages'

interface MyCertificatesPageProps {
  organizationId: string
  organizationName: string
}

/** A student's own certificates of completion, issued by their school */
export function MyCertificatesPage({ organizationId, organizationName }: MyCertificatesPageProps) {
  const m = useMessages(issuedCertificatesMessages)
  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto print:h-auto print:overflow-visible">
      <div className="print:hidden">
        <DashboardPageHeader icon={Award} title={m.certificates} subtitle={organizationName} />
      </div>
      <div className="px-[clamp(20px,3.4vw,44px)] pb-10 print:p-0">
        <IssuedCertificates organizationId={organizationId} />
      </div>
    </div>
  )
}
