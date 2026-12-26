import type { CSSProperties } from 'react'
import { Building2, Presentation, School, UserRound } from 'lucide-react'
import { useMessages } from '#/lib/i18n'
import { builtForMessages } from './BuiltFor.messages'

const i = (n: number) => ({ '--i': n }) as CSSProperties

const BUILT_FOR_ICONS = [School, Building2, Presentation, UserRound]

const RULE = 'rgba(231,238,243,0.12)'

interface BuiltForProps {
  labelId?: string
}

/** The four organization types as one quiet, evenly divided strip: one colour, the names leading, the icons in support */
export function BuiltFor({ labelId = 'built-for-label' }: BuiltForProps) {
  const m = useMessages(builtForMessages)
  return (
    // Near-solid navy, so the names read the same over the photo as over the field
    <div
      className="mt-[clamp(32px,5vh,56px)] mb-[clamp(24px,4vh,40px)] grid grid-cols-[auto_minmax(0,1fr)] items-stretch overflow-hidden rounded-card bg-[rgba(22,45,66,0.9)] shadow-[inset_0_0_0_1px_rgba(231,238,243,0.1),0_24px_48px_-28px_rgba(6,18,30,0.7)] backdrop-blur-[14px] max-[1080px]:grid-cols-1"
      style={{ '--rule': RULE } as CSSProperties}
    >
      <p
        className="flex items-center gap-3 px-[clamp(20px,2.4vw,32px)] text-[0.84rem] font-semibold tracking-[0.08em] text-on-navy-2 uppercase shadow-[inset_-1px_0_0_var(--rule)] max-[1080px]:px-5 max-[1080px]:pt-4 max-[1080px]:pb-3 max-[1080px]:shadow-[inset_0_-1px_0_var(--rule)]"
        id={labelId}
      >
        {m.builtFor}
      </p>
      {/* A grid with 1px gaps over the rule colour, so the dividers stay right at every column count */}
      <ul aria-labelledby={labelId} className="grid grid-cols-4 gap-px bg-(--rule) max-[860px]:grid-cols-2 max-[340px]:grid-cols-1">
        {BUILT_FOR_ICONS.map((Icon, n) => ({ Icon, label: m.types[n] ?? '' })).map(({ Icon, label }, n) => (
          <li
            key={label}
            style={i(n)}
            className="group flex min-w-0 items-center gap-3 bg-[rgb(22,45,66)] px-[clamp(16px,2.2vw,30px)] py-[22px] motion-safe:animate-built-for-in motion-safe:[animation-delay:calc(var(--i)*90ms+1100ms)] max-[1080px]:py-4"
          >
            <Icon className="flex-none text-on-navy-2 transition-colors duration-200 ease-out group-hover:text-green" size={19} strokeWidth={1.6} aria-hidden="true" />
            <span className="min-w-0 font-display text-[clamp(1rem,1.2vw,1.12rem)] leading-tight font-semibold tracking-[-0.015em] text-balance text-white">
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
