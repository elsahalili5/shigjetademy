import { PageHeader } from '#/components/PageHeader'
import { Features } from '#/components/Features'
import { DayTimeline } from '#/components/DayTimeline'
import { useTitle } from '#/lib/use-title'
import { createFileRoute } from '@tanstack/react-router'
import { useMessages } from '#/lib/i18n'
import { featuresPageMessages } from './-features.messages'

export const Route = createFileRoute('/(app)/features')({
  component: FeaturesPage,
})

function FeaturesPage() {
  const m = useMessages(featuresPageMessages)
  useTitle(m.pageTitle)
  return (
    <>
      <PageHeader
        id="features-page-title"
        title={
          <>
            {m.titleStart} <em>{m.titleEnd}</em>
          </>
        }
        intro={m.intro}
      />
      <Features />
      <DayTimeline />
    </>
  )
}
