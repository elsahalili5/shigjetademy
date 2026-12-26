import { PageHeader } from '#/components/PageHeader'
import { Faq } from '#/components/Faq'
import { useTitle } from '#/lib/use-title'
import { createFileRoute } from '@tanstack/react-router'
import { useMessages } from '#/lib/i18n'
import { resourcesPageMessages } from './-resources.messages'

export const Route = createFileRoute('/(app)/resources')({
  component: ResourcesPage,
})

function ResourcesPage() {
  const m = useMessages(resourcesPageMessages)
  useTitle(m.pageTitle)
  return (
    <>
      <PageHeader
        id="resources-page-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />
      <Faq />
    </>
  )
}
