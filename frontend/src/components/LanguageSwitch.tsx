import { Languages } from 'lucide-react'
import { LOCALES, LOCALE_NAMES, useLocale } from '#/lib/i18n'
import { useChooseLocale } from '#/modules/auth/hooks/use-choose-locale'

interface LanguageSwitchProps {
  /** Light text for the navy surfaces, dark text for the light ones */
  tone?: 'light' | 'dark'
  /** One small button that switches to the other language, for tight bars; a round one beside the dashboard's bell; a full-width row with the names, for the phone menu; the default shows both */
  variant?: 'both' | 'compact' | 'menu' | 'header'
}

const SHORT_NAMES = { en: 'EN', sq: 'SQ' } as const

const COMPACT_TONE_CLASSES = {
  light: 'border-white/25 text-on-navy-2 hover:border-white/50 hover:text-white',
  dark: 'border-rule-strong text-ink-2 hover:border-ink-3 hover:text-ink',
} as const

const LABELS = { en: 'Language', sq: 'Gjuha' } as const

/** English or Albanian for the whole app; the choice is remembered in this browser, and on the account when signed in */
export function LanguageSwitch({ tone = 'dark', variant = 'both' }: LanguageSwitchProps) {
  const locale = useLocale()
  const localeChoice = useChooseLocale()
  if (variant === 'compact') {
    const other = locale === 'en' ? 'sq' : 'en'
    return (
      <button
        type="button"
        lang={other}
        aria-label={LOCALE_NAMES[other]}
        title={LOCALE_NAMES[other]}
        className={`inline-flex min-h-9 min-w-10 shrink-0 items-center justify-center rounded-full border px-2.5 text-[0.8rem] font-semibold transition-colors ${COMPACT_TONE_CLASSES[tone]}`}
        onClick={() => localeChoice.chooseLocale(other)}
      >
        {SHORT_NAMES[other]}
      </button>
    )
  }
  if (variant === 'header') {
    const other = locale === 'en' ? 'sq' : 'en'
    return (
      <button
        type="button"
        lang={other}
        aria-label={LOCALE_NAMES[other]}
        title={LOCALE_NAMES[other]}
        className="group inline-flex h-11 flex-none items-center justify-center gap-1.5 rounded-full border border-rule bg-white px-3.5 max-[640px]:w-11 max-[640px]:px-0 text-[0.9rem] font-bold text-green-deep shadow-[0_1px_2px_rgba(22,34,46,0.05),0_10px_24px_-14px_rgba(22,34,46,0.3)] transition-[background-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:bg-green-wash active:translate-y-0 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
        onClick={() => localeChoice.chooseLocale(other)}
      >
        <Languages size={18} strokeWidth={1.8} aria-hidden="true" />
        <span className="max-[640px]:hidden">{SHORT_NAMES[other]}</span>
      </button>
    )
  }
  if (variant === 'menu') {
    return (
      <div role="group" aria-label={LABELS[locale]} className="flex items-center justify-between gap-3 border-b border-rule py-3 pr-1 pl-1">
        <span className="text-[1.1rem] font-semibold text-ink-2" aria-hidden="true">
          {LABELS[locale]}
        </span>
        <span className="inline-flex gap-1 rounded-full bg-mist-deep p-1">
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              lang={option}
              aria-pressed={option === locale}
              className="min-h-10 rounded-full px-4 text-[0.95rem] font-semibold text-ink-2 transition-colors hover:text-ink aria-pressed:bg-navy aria-pressed:text-white"
              onClick={() => localeChoice.chooseLocale(option)}
            >
              {LOCALE_NAMES[option]}
            </button>
          ))}
        </span>
      </div>
    )
  }
  const toneClass = tone === 'light' ? 'border-white/25 text-on-navy/80 aria-pressed:bg-white aria-pressed:text-navy' : 'border-rule-strong text-ink-2 aria-pressed:bg-navy aria-pressed:text-white'
  return (
    <div role="group" aria-label={LABELS[locale]} className="inline-flex shrink-0 gap-0.5 rounded-full border p-0.5 text-[0.8rem] font-semibold" data-tone={tone}>
      {LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={option === locale}
          aria-label={LOCALE_NAMES[option]}
          className={`min-h-8 min-w-9 rounded-full px-2 transition-colors ${toneClass}`}
          onClick={() => localeChoice.chooseLocale(option)}
        >
          {SHORT_NAMES[option]}
        </button>
      ))}
    </div>
  )
}
