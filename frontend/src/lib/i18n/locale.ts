// The interface language: English unless the visitor picks Albanian, remembered in this browser. A tiny store, so any component reads it with
// useLocale and the formatters read it with getLocale; switching re-renders the whole app (see LocaleRoot).
import { useSyncExternalStore } from 'react'
import { DEFAULT_LOCALE, LOCALES } from '@shigjetademy/shared/auth'
import type { Locale } from '@shigjetademy/shared/auth'

export { DEFAULT_LOCALE, LOCALES }
export type { Locale }

export const LOCALE_NAMES = { en: 'English', sq: 'Shqip' } as const satisfies Record<Locale, string>

const STORAGE_KEY = 'shigjetademy.locale'

const isLocale = (value: unknown): value is Locale => LOCALES.some((locale) => locale === value)

const readStoredLocale = (): Locale => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return isLocale(stored) ? stored : DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

let current: Locale = typeof window === 'undefined' ? DEFAULT_LOCALE : readStoredLocale()
const listeners = new Set<() => void>()

export const getLocale = () => current

/** The locale Intl formats in: Albanian for sq, the browser's own for English, as before translations existed */
export const getIntlLocale = () => (current === 'sq' ? 'sq-AL' : undefined)

export const setLocale = (next: Locale) => {
  if (next === current) return
  current = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // A private window may refuse storage; the choice then lasts until the page reloads
  }
  document.documentElement.lang = next
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useLocale = () => useSyncExternalStore(subscribe, getLocale, () => DEFAULT_LOCALE)
