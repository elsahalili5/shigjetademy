import type { ReactNode } from 'react'

export type TestBadgeTone = 'green' | 'kraft' | 'coral' | 'amber' | 'muted'

const TONE_CLASSES: Record<TestBadgeTone, string> = {
  green: 'bg-green-wash text-green-deep',
  kraft: 'bg-kraft-wash text-kraft-ink',
  coral: 'bg-coral-wash text-coral-deep',
  amber: 'bg-amber-wash text-ink',
  muted: 'bg-mist text-ink-2',
}

interface TestBadgeProps {
  tone: TestBadgeTone
  children: ReactNode
}

/** A small status pill, in the payments badges' style */
export function TestBadge({ tone, children }: TestBadgeProps) {
  return <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[0.85rem] font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}>{children}</span>
}
