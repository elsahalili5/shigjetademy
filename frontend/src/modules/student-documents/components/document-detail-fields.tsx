import { useId } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { STUDENT_DOCUMENT_KINDS, STUDENT_DOCUMENT_KIND_LABELS, STUDENT_DOCUMENT_NOTE_MAX_LENGTH } from '@shigjetademy/shared/student-documents'
import { FormField } from '#/components/FormField'
import { SelectField } from '#/components/SelectField'
import { fieldProps } from '#/lib/field-props'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { useMessages } from '#/lib/i18n'
import { documentDetailFieldsMessages } from './document-detail-fields.messages'

interface DocumentDetailFieldsProps {
  register: {
    kind: UseFormRegisterReturn<'kind'>
    note: UseFormRegisterReturn<'note'>
    expires_on: UseFormRegisterReturn<'expires_on'>
  }
  errors: { kind?: string; note?: string; expires_on?: string }
  isPending: boolean
}

/** A document's type, an optional note and an optional expiry, shared by the upload and edit forms */
export function DocumentDetailFields({ register, errors, isPending }: DocumentDetailFieldsProps) {
  const m = useMessages(documentDetailFieldsMessages)
  const ids = { kind: useId(), note: useId(), expires: useId() }
  return (
    <>
      <SelectField id={ids.kind} label={m.type} error={errors.kind} disabled={isPending} {...register.kind}>
        {STUDENT_DOCUMENT_KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {STUDENT_DOCUMENT_KIND_LABELS[kind]}
          </option>
        ))}
      </SelectField>
      <FormField id={ids.note} label={m.note} hint={m.optional} error={errors.note}>
        <input id={ids.note} className={INPUT_CLASS} maxLength={STUDENT_DOCUMENT_NOTE_MAX_LENGTH} placeholder={m.likePassportOrSwimming} {...fieldProps({ id: ids.note, error: errors.note, isPending })} {...register.note} />
      </FormField>
      <FormField id={ids.expires} label={m.expiresOn} hint={m.optionalForIdsAnd} error={errors.expires_on}>
        <input id={ids.expires} type="date" className={`${INPUT_CLASS} w-48`} {...fieldProps({ id: ids.expires, error: errors.expires_on, isPending })} {...register.expires_on} />
      </FormField>
    </>
  )
}
