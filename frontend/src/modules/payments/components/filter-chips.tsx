import { useMessages } from '#/lib/i18n'
import { filterChipsMessages } from './filter-chips.messages'
interface FilterChipsProps<TOption extends string> {
  label: string
  options: readonly TOption[]
  labels: Record<TOption, string>
  current: TOption
  onChange: (option: TOption) => void
}

/** A small filter for the list under it: one chip per choice, the chosen one filled */
export function FilterChips<TOption extends string>({ label, options, labels, current, onChange }: FilterChipsProps<TOption>) {
  const m = useMessages(filterChipsMessages)
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="text-[0.93rem] text-ink-3" aria-hidden="true">
        {m.show}
      </span>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={option === current}
          className="min-h-9 rounded-full border border-rule px-3.5 text-[0.93rem] font-semibold text-ink-2 transition-colors duration-150 hover:border-ink-3 hover:text-ink aria-selected:border-green-deep aria-selected:bg-green-wash aria-selected:text-green-deep"
          onClick={() => onChange(option)}
        >
          {labels[option]}
        </button>
      ))}
    </div>
  )
}
