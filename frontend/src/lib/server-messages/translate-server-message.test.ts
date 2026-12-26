import { describe, expect, it } from 'vitest'
import { setLocale } from '#/lib/i18n'
import { translateFieldMessage, translateServerMessage } from './translate-server-message'

describe('server messages in the reader’s language', () => {
  it('leaves English as the server wrote it', () => {
    expect(translateServerMessage('This group is full.')).toBe('This group is full.')
  })

  it('looks up a fixed message in Albanian', () => {
    setLocale('sq')
    expect(translateServerMessage('This group is full.')).toBe('Ky grup është plot.')
  })

  it('keeps the values a message carries', () => {
    setLocale('sq')
    expect(translateServerMessage('This register opens at 09:00.')).toBe('Ky regjistër hapet në 09:00.')
    expect(translateServerMessage('This lecturer already has a login.')).toBe('Ky ligjërues ka tashmë një llogari.')
  })

  it('gives a general line for a failure that only names what failed', () => {
    setLocale('sq')
    expect(translateServerMessage('Failed to update group')).toBe('Veprimi nuk u krye. Provoni përsëri.')
  })

  it('leaves a message it doesn’t know in English, and a missing field message missing', () => {
    setLocale('sq')
    expect(translateServerMessage('Brand new refusal')).toBe('Brand new refusal')
    expect(translateFieldMessage(undefined)).toBeUndefined()
  })
})
