import type { SendBlockedReason } from '@shigjetademy/shared/inbox'
import { localized } from '#/lib/i18n'

/** What the composer says in place of a message box when a conversation can be read but not written to */
export const SEND_BLOCKED_HINTS = localized({
  en: {
    studentMessagingDisabled: 'Messaging between students and the school’s teachers and admins is turned off. You can still read this conversation.',
    notAllowed: 'You can’t send messages in this conversation anymore. You can still read it.',
  } satisfies Record<SendBlockedReason, string>,
  sq: {
    studentMessagingDisabled: 'Mesazhet mes nxënësve dhe mësuesve e administratorëve të shkollës janë çaktivizuar. Mund ta lexoni ende këtë bisedë.',
    notAllowed: 'Nuk mund të dërgoni më mesazhe në këtë bisedë. Mund ta lexoni ende.',
  },
})
