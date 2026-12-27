import { useLocale, useMessages } from '#/lib/i18n'
import type { Locale } from '#/lib/i18n'
import type { ModuleSlug } from '#/lib/modules'
import { moduleScreenshotMessages } from './ModuleScreenshot.messages'

// Captures of the demo school's pages, two per module and language: the desktop layout at 1280×800, and the phone layout at
// 390×720 for small screens. Only the one shown is downloaded. Retake them with the scratchpad shots scripts when the dashboard changes.
const SCREENS = import.meta.glob<string>('../assets/screens/*.jpg', { eager: true, query: '?url', import: 'default' })

const DESKTOP_SCREEN = { width: 1280, height: 800 } as const
const PHONE_SCREEN = { width: 390, height: 720 } as const
/** Below this the phone capture is shown, since the desktop one would be too small to read */
const PHONE_MEDIA = '(max-width: 640px)'

type ScreenForParams = { slug: ModuleSlug; locale: Locale; suffix: '' | '-phone' }

/** The capture in the reader's language, or the English one when that language has none */
const screenFor = ({ slug, locale, suffix }: ScreenForParams) => SCREENS[`../assets/screens/${slug}-${locale}${suffix}.jpg`] ?? SCREENS[`../assets/screens/${slug}-en${suffix}.jpg`]

interface ModuleScreenshotProps {
  slug: ModuleSlug
  moduleName: string
}

/** The module's real dashboard page, in a browser window, in the reader's language */
export function ModuleScreenshot({ slug, moduleName }: ModuleScreenshotProps) {
  const m = useMessages(moduleScreenshotMessages)
  const locale = useLocale()
  const src = screenFor({ slug, locale, suffix: '' })
  const phoneSrc = screenFor({ slug, locale, suffix: '-phone' })
  if (!src) return null
  return (
    <figure className="overflow-hidden rounded-[14px] bg-white shadow-[0_1px_2px_rgba(20,42,61,0.08),0_24px_48px_-24px_rgba(20,42,61,0.45)] ring-1 ring-rule max-[640px]:mx-auto max-[640px]:w-full max-[640px]:max-w-[320px] max-[640px]:rounded-[22px]">
      <div className="flex items-center gap-1.5 border-b border-rule bg-mist px-3.5 py-2.5 max-[640px]:hidden" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-rule-strong" />
        <span className="size-2.5 rounded-full bg-rule-strong" />
        <span className="size-2.5 rounded-full bg-rule-strong" />
      </div>
      <picture>
        {phoneSrc ? <source media={PHONE_MEDIA} srcSet={phoneSrc} width={PHONE_SCREEN.width} height={PHONE_SCREEN.height} /> : null}
        <img className="block h-auto w-full" src={src} alt={m.alt(moduleName)} width={DESKTOP_SCREEN.width} height={DESKTOP_SCREEN.height} decoding="async" />
      </picture>
    </figure>
  )
}
