import { Wallet } from 'lucide-react'
import type { CoursePayment } from '@shigjetademy/shared/payments'
import { describePayment } from '#/lib/payment-terms'
import { useMessages } from '#/lib/i18n'
import { paymentTermsLabelMessages } from './PaymentTerms.messages'

interface PaymentTermsProps {
  payment: CoursePayment
  /** Shown before the terms, like "Fees" */
  label?: string
}

/** What a course charges, in plain words: the price, and when it falls due. Families read it before enrolment, staff while they enrol. */
export function PaymentTerms({ payment, label }: PaymentTermsProps) {
  const m = useMessages(paymentTermsLabelMessages)
  const terms = describePayment(payment)
  return (
    <div className="grid gap-0.5 text-[0.93rem]">
      <span className="flex flex-wrap items-center gap-x-2 text-ink-2">
        <Wallet className="flex-none text-ink-3" size={15} strokeWidth={1.9} aria-hidden="true" />
        {label ?? m.fees}: <strong className="font-semibold text-ink">{terms.summary}</strong>
      </span>
      {payment.payment_type === 'FREE' ? null : (
        <ul className="grid gap-0.5 pl-[23px] text-ink-2" aria-label={m.terms}>
          {terms.details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
