import type { CourseCertificate as CourseCertificateData } from '@shigjetademy/shared/grades'
import { formatPercent } from '#/lib/format-number'
import { useFormatDay } from '#/lib/use-format-date'
import { useMessages } from '#/lib/i18n'
import { courseCertificateMessages } from './course-certificate.messages'

interface CourseCertificateProps {
  certificate: CourseCertificateData
}

/** A certificate of completion as one landscape A4 page: the school, the student, the course and its dates, two results and two signatures. It prints as it looks. */
export function CourseCertificate({ certificate }: CourseCertificateProps) {
  const m = useMessages(courseCertificateMessages)
  const formatDay = useFormatDay()
  const studentName = `${certificate.student.first_name} ${certificate.student.last_name}`
  // "English B2" already says B2, so the level shows only when the name leaves it out
  const hasOwnLevel = !!certificate.course.level && !certificate.course.name.toLowerCase().includes(certificate.course.level.toLowerCase())
  const results = [
    { term: m.attendance, value: certificate.attendance_percent === null ? '–' : formatPercent(certificate.attendance_percent) },
    { term: m.finalResult, value: certificate.average_percent === null ? '–' : formatPercent(certificate.average_percent) },
  ]
  const signatures = [
    { role: m.lecturer, name: certificate.lecturer_name },
    { role: m.director, name: certificate.director_name },
  ]

  return (
    <article
      className="mx-auto aspect-[297/210] w-full max-[640px]:aspect-auto max-w-[297mm] bg-white p-[clamp(10px,2.4vw,28px)] text-ink [page:certificate] [print-color-adjust:exact] print:h-[210mm] print:max-w-none print:p-[10mm]"
      aria-label={m.certificateFor({ name: studentName })}
    >
      <div className="grid h-full grid-rows-[auto_1fr_auto] gap-[clamp(10px,2vw,24px)] border-[3px] border-navy p-[clamp(6px,1vw,10px)] outline outline-1 outline-offset-[-9px] outline-green-deep">
        <header className="grid justify-items-center gap-1 pt-[clamp(10px,2.6vw,34px)] text-center">
          <p className="font-data text-[clamp(0.62rem,1.2vw,0.86rem)] tracking-[0.22em] text-green-deep uppercase">{certificate.organization.name}</p>
          <h1 className="font-display text-[clamp(1.4rem,4.2vw,3.1rem)] leading-none font-[680] tracking-[-0.03em]">{m.certificateOfCompletion}</h1>
        </header>

        <div className="grid content-center justify-items-center gap-[clamp(4px,1vw,12px)] px-[6%] text-center">
          <p className="text-[clamp(0.75rem,1.5vw,1.05rem)] text-ink-2">{m.thisCertifiesThat}</p>
          <p className="border-b border-rule-strong px-6 pb-1 font-display text-[clamp(1.5rem,4.6vw,3.4rem)] leading-tight font-[650] tracking-[-0.02em]">{studentName}</p>
          <p className="text-[clamp(0.75rem,1.5vw,1.05rem)] text-ink-2">{m.hasCompletedTheCourse}</p>
          <p className="font-display text-[clamp(1.05rem,2.6vw,1.9rem)] leading-tight font-[650]">
            {certificate.course.name}
            {hasOwnLevel ? <span className="text-ink-2">{m.level(certificate.course.level)}</span> : null}
          </p>
          <p className="text-[clamp(0.72rem,1.4vw,1rem)] text-ink-2">
            {m.withGroup({ group: certificate.group.name, from: formatDay(certificate.started_on), to: formatDay(certificate.finished_on) })}
          </p>
          <dl className="mt-[clamp(4px,1vw,12px)] flex gap-[clamp(16px,5vw,64px)]">
            {results.map((result) => (
              <div key={result.term} className="grid justify-items-center">
                <dt className="text-[clamp(0.6rem,1.1vw,0.82rem)] tracking-[0.08em] text-ink-3 uppercase">{result.term}</dt>
                <dd className="tabular font-display text-[clamp(1rem,2.4vw,1.75rem)] font-[680]">{result.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <footer className="grid grid-cols-[1fr_auto_1fr] items-end gap-[clamp(8px,3vw,40px)] px-[6%] pb-[clamp(8px,2vw,26px)]">
          {signatures.map((signature, index) => (
            <div key={signature.role} className={`grid gap-1 text-center ${index === 1 ? 'col-start-3' : ''}`}>
              <span className="min-h-[1.4em] text-[clamp(0.68rem,1.3vw,0.95rem)] font-semibold">{signature.name ?? ''}</span>
              <span className="border-t border-ink pt-1 text-[clamp(0.6rem,1.1vw,0.82rem)] text-ink-3">{signature.role}</span>
            </div>
          ))}
          <div className="col-start-2 row-start-1 grid justify-items-center gap-0.5 text-center text-[clamp(0.55rem,1vw,0.78rem)] text-ink-3">
            <span>{m.issuedOn(formatDay(certificate.issued_on))}</span>
            <span className="font-data tracking-[0.06em]">{m.number(certificate.certificate_number)}</span>
            {certificate.organization.address ? <span>{certificate.organization.address}</span> : null}
          </div>
        </footer>
      </div>
    </article>
  )
}
