import type { MemberRole } from '@shigjetademy/shared/auth'
import type { InboxContact } from '@shigjetademy/shared/inbox'
import { localized } from '#/lib/i18n'

type ContactGroupDefinition = {
  title: string
  roles: readonly MemberRole[]
}

const CONTACT_GROUPS = localized<{ groups: readonly ContactGroupDefinition[] }>({
  en: {
    groups: [
      { title: 'School staff', roles: ['OWNER', 'ADMIN'] },
      { title: 'Lecturers', roles: ['LECTURER'] },
      { title: 'Students', roles: ['STUDENT'] },
      { title: 'Parents and guardians', roles: ['GUARDIAN'] },
    ],
  },
  sq: {
    groups: [
      { title: 'Stafi i shkollës', roles: ['OWNER', 'ADMIN'] },
      { title: 'Ligjëruesit', roles: ['LECTURER'] },
      { title: 'Nxënësit', roles: ['STUDENT'] },
      { title: 'Prindërit dhe kujdestarët', roles: ['GUARDIAN'] },
    ],
  },
})

export type ContactGroup = {
  title: string
  contacts: InboxContact[]
}

/** The contacts under their role's heading, in a fixed order, leaving out headings nobody falls under */
export const groupContacts = (contacts: readonly InboxContact[]): ContactGroup[] =>
  CONTACT_GROUPS.groups.map(({ title, roles }) => ({ title, contacts: contacts.filter((contact) => roles.includes(contact.role)) })).filter((group) => group.contacts.length > 0)
