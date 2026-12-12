import type { CSSProperties } from 'react'
import { Building2, Presentation, School, UserRound } from 'lucide-react'

const i = (n: number) => ({ '--i': n }) as CSSProperties

const BUILT_FOR = [
  { icon: School, label: 'Schools' },
  { icon: Building2, label: 'Academies' },
  { icon: Presentation, label: 'Training centres' },
  { icon: UserRound, label: 'Independent educators' },
]

const RULE = 'rgba(231,238,243,0.12)'

interface BuiltForProps {
  labelId?: string
}

/** The four organization types as one quiet, evenly divided strip: one colour, the names leading, the icons in support */
export function BuiltFor({ labelId = 'built-for-label' }: BuiltForProps) {
  return (
    // Near-solid navy, so the names read the same over the photo as over the field
    <div
      className="mt-[clamp(32px,5vh,56px)] mb-[clamp(24px,4vh,40px)] grid grid-cols-[auto_minmax(0,1fr)] items-stretch overflow-hidden rounded-card bg-[rgba(22,45,66,0.9)] shadow-[inset_0_0_0_1px_rgba(231,238,243,0.1),0_24px_48px_-28px_rgba(6,18,30,0.7)] backdrop-blur-[14px] max-[1080px]:grid-cols-1"
      style={{ '--rule': RULE } as CSSProperties}
    >
      <p
        className="flex items-center gap-3 px-[clamp(20px,2.4vw,32px)] text-[0.84rem] font-semibold tracking-[0.08em] text-on-navy-2 uppercase shadow-[inset_-1px_0_0_var(--rule)] max-[1080px]:px-5 max-[1080px]:pt-4 max-[1080px]:pb-1 max-[1080px]:shadow-none"
        id={labelId}
      >
        Built for
      </p>
      <ul aria-labelledby={labelId} className="flex max-[760px]:grid max-[760px]:grid-cols-2">
        {BUILT_FOR.map(({ icon: Icon, label }, n) => (
          <li
            key={label}
            style={i(n)}
            className="group flex min-w-0 flex-auto items-center gap-3 px-[clamp(18px,2.2vw,30px)] py-[22px] motion-safe:animate-built-for-in motion-safe:[animation-delay:calc(var(--i)*90ms+1100ms)] [&+li]:shadow-[inset_1px_0_0_var(--rule)] max-[1080px]:py-4 max-[760px]:px-5 max-[760px]:[&+li]:shadow-none max-[760px]:nth-[n+3]:shadow-[inset_0_1px_0_var(--rule)] max-[760px]:even:shadow-[inset_1px_0_0_var(--rule)] max-[760px]:nth-4:shadow-[inset_1px_0_0_var(--rule),inset_0_1px_0_var(--rule)]"
          >
            <Icon className="flex-none text-on-navy-2 transition-colors duration-200 ease-out group-hover:text-green" size={19} strokeWidth={1.6} aria-hidden="true" />
            <span className="font-display text-[clamp(1rem,1.2vw,1.12rem)] leading-tight font-semibold tracking-[-0.015em] whitespace-nowrap text-white max-[760px]:whitespace-normal">
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
