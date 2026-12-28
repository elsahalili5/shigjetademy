import { useState } from 'react'
import { Award, Download } from 'lucide-react'
import type { IssuedCertificate } from '@shigjetademy/shared/grades'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useFormatDate } from '#/lib/use-format-date'
import { useIssuedCertificates } from '../hooks/use-issued-certificates'
import { CourseCertificate } from './course-certificate'
import { useMessages } from '#/lib/i18n'
import { issuedCertificatesMessages } from './issued-certificates.messages'

interface IssuedCertificatesProps {
  organizationId: string
}

/** The certificates the school issued to the student, or a parent's linked child: a list to pick from, and the picked one to read and download */
export function IssuedCertificates({ organizationId }: IssuedCertificatesProps) {
  const m = useMessages(issuedCertificatesMessages)
  const certificates = useIssuedCertificates(organizationId)
  const [pickedId, setPickedId] = useState<string | null>(null)

  if (certificates.status === 'error') return <LoadError what={m.certificates} onRetry={() => void certificates.refetch()} />
  if (!certificates.data) return <SkeletonRows />
  if (certificates.data.length === 0) return <EmptyMessage icon={Award} title={m.noCertificatesYet} text={m.noCertificatesHint} />
  const picked = certificates.data.find((item) => item.id === pickedId) ?? certificates.data[0]

  return (
    <div className="grid gap-5 print:block">
      <ul className="rounded-card border border-rule print:hidden" aria-label={m.certificates}>
        {certificates.data.map((item) => (
          <CertificateRow key={item.id} item={item} isPicked={item.id === picked.id} onPick={setPickedId} />
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={() => window.print()}>
          <Download size={17} strokeWidth={2} aria-hidden="true" />
          {m.downloadPdf}
        </button>
        <p className="text-[0.93rem] text-ink-2">{m.inThePrintWindow}</p>
      </div>
      <div className="rounded-card border border-rule shadow-card print:rounded-none print:border-0 print:shadow-none">
        <CourseCertificate certificate={picked.certificate} />
      </div>
    </div>
  )
}

interface CertificateRowProps {
  item: IssuedCertificate
  isPicked: boolean
  onPick: (id: string) => void
}

function CertificateRow({ item, isPicked, onPick }: CertificateRowProps) {
  const m = useMessages(issuedCertificatesMessages)
  const formatDate = useFormatDate()
  const { course, group, certificate_number: number } = item.certificate
  return (
    <li className="border-b border-rule last:border-b-0">
      <button
        type="button"
        aria-current={isPicked ? 'true' : undefined}
        aria-label={m.openFor(course.name)}
        className="flex w-full flex-wrap items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-mist aria-[current=true]:bg-green-wash"
        onClick={() => onPick(item.id)}
      >
        <span className="grid size-10 flex-none place-items-center rounded-xl bg-kraft-wash text-kraft-ink" aria-hidden="true">
          <Award size={19} strokeWidth={1.8} />
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="font-semibold break-words">
            {course.name} · {group.name}
          </span>
          <span className="text-[0.93rem] text-ink-2">
            {m.issuedOn(formatDate(item.issued_at))} · <span className="font-data">{number}</span>
          </span>
        </span>
        <span className="text-[0.95rem] font-semibold text-green-deep">{m.open}</span>
      </button>
    </li>
  )
}
