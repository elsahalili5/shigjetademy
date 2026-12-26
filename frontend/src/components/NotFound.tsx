import { PageHeader } from '#/components/PageHeader'
import { Link } from '@tanstack/react-router'
import { useTitle } from '#/lib/use-title'
import { useMessages } from '#/lib/i18n'
import { notFoundMessages } from './NotFound.messages'

export function NotFound() {
  const m = useMessages(notFoundMessages)
  useTitle(m.pageTitle)
  return (
    <PageHeader
      id="not-found-title"
      title={m.title}
      intro={m.intro}
    >
      <Link className="button bg-green text-navy shadow-[0_1px_2px_rgba(0,0,0,0.2),0_14px_28px_-12px_rgba(31,176,139,0.55)] hover:bg-[#2bc49c]" to="/home">
        {m.home}
      </Link>
    </PageHeader>
  )
}
