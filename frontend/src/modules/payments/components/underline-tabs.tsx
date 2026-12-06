interface UnderlineTabsProps<TTab extends string> {
  label: string
  tabs: readonly TTab[]
  labels: Record<TTab, string>
  current: TTab
  onChange: (tab: TTab) => void
}

/** The page's sections as tabs on a rule, the same look as the profile and child tabs */
export function UnderlineTabs<TTab extends string>({ label, tabs, labels, current, onChange }: UnderlineTabsProps<TTab>) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-rule">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={tab === current}
          className="-mb-px min-h-11 border-b-2 border-transparent px-3.5 py-2.5 font-semibold text-ink-2 transition-colors duration-150 hover:text-ink aria-selected:border-green-deep aria-selected:text-ink"
          onClick={() => onChange(tab)}
        >
          {labels[tab]}
        </button>
      ))}
    </div>
  )
}
