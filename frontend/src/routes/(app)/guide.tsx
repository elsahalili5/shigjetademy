import { createFileRoute } from '@tanstack/react-router'
import { GuidePage } from '#/components/GuidePage'

export const Route = createFileRoute('/(app)/guide')({
  component: GuidePage,
})
