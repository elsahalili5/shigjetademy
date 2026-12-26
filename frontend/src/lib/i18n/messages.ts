import { getLocale, useLocale } from './locale'
import type { Locale } from './locale'

/** A unit's copy in every language; Albanian must have exactly the English keys and shapes, so a missing translation fails the type check */
export type Messages<T> = Record<Locale, T>

export const defineMessages = <T extends Record<string, unknown>>(messages: { en: T; sq: NoInfer<T> }): Messages<T> => messages

/** The unit's copy in the current language */
export const useMessages = <T>(messages: Messages<T>): T => messages[useLocale()]

/**
 * Copy for module-level tables (labels by status, role or kind) that many components share: each lookup reads the current language,
 * so callers keep using it like a plain object. Read it during render, never copy it into module-level values.
 */
export const localized = <T extends Record<string, unknown>>(messages: { en: T; sq: NoInfer<T> }): T =>
  new Proxy<T>(messages.en, {
    get: (_target, key) => Reflect.get(messages[getLocale()], key),
    ownKeys: () => Reflect.ownKeys(messages[getLocale()]),
    getOwnPropertyDescriptor: (_target, key) => Reflect.getOwnPropertyDescriptor(messages[getLocale()], key),
  })
