import { useEffect } from 'react'
import { useLocale } from '#/lib/i18n'
import { PAGE_TITLES_SQ } from './page-titles.sq'

const SUFFIX = ' · Shigjetademy'

/** The title in the current language: an English page name before " · Shigjetademy" is swapped for its Albanian one */
const translateTitle = (title: string) => {
  if (!title.endsWith(SUFFIX)) return title
  const name = title.slice(0, -SUFFIX.length)
  const translated = PAGE_TITLES_SQ[name]
  return translated ? `${translated}${SUFFIX}` : title
}

/** Keeps the tab title in step with the page and the language. */
export function useTitle(title: string) {
  const locale = useLocale()
  const shown = locale === 'sq' ? translateTitle(title) : title
  useEffect(() => {
    document.title = shown
  }, [shown])
}
