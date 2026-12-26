import { Fragment, useEffect } from 'react'
import type { ReactNode } from 'react'
import { useLocale } from './locale'

interface LocaleRootProps {
  children: ReactNode
}

/** Re-renders the whole app when the language changes, so every formatted date and number follows, and keeps <html lang> in step */
export function LocaleRoot({ children }: LocaleRootProps) {
  const locale = useLocale()
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  return <Fragment key={locale}>{children}</Fragment>
}
