import { Hero } from "#/components/Hero";
import { Patchwork } from "#/components/Patchwork";
import { BeforeAfter } from "#/components/BeforeAfter";
import { DayTimeline } from "#/components/DayTimeline";
import { Roles } from "#/components/Roles";
import { Anywhere } from "#/components/Anywhere";
import { Testimonials } from "#/components/Testimonials";
import { ClosingCta } from "#/components/ClosingCta";
import { useTitle } from '#/lib/use-title'
import { createFileRoute } from '@tanstack/react-router'
import { useMessages } from '#/lib/i18n'
import { homePageMessages } from './-home.messages'

export const Route = createFileRoute('/(app)/home')({
  component: Home,
})
;

function Home() {
  const m = useMessages(homePageMessages)
  useTitle(m.title);
  return (
    <>
      <Hero />

      <BeforeAfter />
      <Roles />
      <Patchwork />

      <Anywhere />

      <DayTimeline />
      {/* <Workflow /> */}
      <Testimonials />
      <ClosingCta />
    </>
  );
}
