import { PageHeader } from '#/components/PageHeader'
import { Demo } from '#/components/Demo'
import { ContactChannels } from '#/components/ContactChannels'
import { useTitle } from '#/lib/use-title'
import { createFileRoute } from '@tanstack/react-router'
import { useMessages } from '#/lib/i18n'
import { contactPageMessages } from './-contact.messages'

export const Route = createFileRoute('/(app)/contact')({
  component: ContactPage,
})

function ContactPage() {
  const m = useMessages(contactPageMessages)
  useTitle(m.pageTitle)
  return (
    <>
      <PageHeader
        id="contact-page-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />
      <ContactChannels />
      <Demo />
    </>
  )
}
