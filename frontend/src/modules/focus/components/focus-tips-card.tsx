import { Coffee, Smartphone, SquareStack } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useMessages, localized } from '#/lib/i18n'
import { focusTipsCardMessages } from './focus-tips-card.messages'

type FocusTip = {
  icon: LucideIcon
  text: string
}

const FOCUS_TIP_ICONS = [Smartphone, SquareStack, Coffee]

const FOCUS_TIP_TEXTS = localized({
  en: { tips: ['Put your phone face down, out of reach.', 'Keep open only what this goal needs.', 'When it rings, take a 5 minute break.'] },
  sq: { tips: ['Vendoseni telefonin me ekran poshtë, larg dorës.', 'Mbani hapur vetëm atë që i duhet këtij qëllimi.', 'Kur të bjerë zilja, bëni 5 minuta pushim.'] },
})

const getFocusTips = (): readonly FocusTip[] => FOCUS_TIP_ICONS.map((icon, n) => ({ icon, text: FOCUS_TIP_TEXTS.tips[n] ?? '' }))

/** Three short habits for a good session */
export function FocusTipsCard() {
  const m = useMessages(focusTipsCardMessages)
  return (
    <section aria-label={m.focusTips} className="rounded-[28px] bg-kraft-wash p-6">
      <h2 className="font-data text-[0.78rem] tracking-[0.06em] text-kraft-ink uppercase">{m.beforeYouStart}</h2>
      <ul className="mt-4 grid gap-3">
        {getFocusTips().map((tip) => (
          <li key={tip.text} className="flex items-center gap-3 text-kraft-ink">
            <span className="grid size-9 flex-none place-items-center rounded-xl bg-white/70" aria-hidden="true">
              <tip.icon size={17} strokeWidth={1.9} />
            </span>
            {tip.text}
          </li>
        ))}
      </ul>
    </section>
  )
}
