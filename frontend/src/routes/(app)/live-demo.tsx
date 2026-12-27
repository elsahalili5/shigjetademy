import { createFileRoute } from '@tanstack/react-router'
import { DemoPage } from '#/modules/demo/components/demo-page'

export const Route = createFileRoute('/(app)/live-demo')({
  component: DemoPage,
})
