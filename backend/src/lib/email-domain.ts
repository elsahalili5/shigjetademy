// Whether an email address's domain can receive mail at all, checked before an account is created, so made-up domains
// (asdf@asdf.xyz, a typo like gmail.con) and throwaway inboxes are refused at sign-up. The emailed confirmation link proves the rest.
import { promises as dns } from 'node:dns'

/** Throwaway inbox services; an account on one can't be reached a week later */
const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  'burnermail.io',
  'dispostable.com',
  'emailondeck.com',
  'fakeinbox.com',
  'getnada.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'mailinator.com',
  'maildrop.cc',
  'mailnesia.com',
  'mintemail.com',
  'mohmal.com',
  'sharklasers.com',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'throwawaymail.com',
  'trashmail.com',
  'yopmail.com',
])

/** The big inbox providers, by the name before the dot; a near miss of one is a typo, even when someone has registered it */
const PROVIDERS = [
  { name: 'gmail', domain: 'gmail.com' },
  { name: 'googlemail', domain: 'googlemail.com' },
  { name: 'yahoo', domain: 'yahoo.com' },
  { name: 'hotmail', domain: 'hotmail.com' },
  { name: 'outlook', domain: 'outlook.com' },
  { name: 'icloud', domain: 'icloud.com' },
  { name: 'protonmail', domain: 'protonmail.com' },
] as const

/** Real domains a letter away from a provider */
const LOOKALIKE_REAL_NAMES = new Set(['mail', 'ymail', 'cloud', 'email'])

/** What .com turns into when mistyped */
const MISTYPED_COM = new Set(['c', 'co', 'cm', 'om', 'con', 'cpm', 'vom', 'xom', 'ocm', 'comm', 'coom'])

/** Letters to add, drop, change or swap with a neighbour to turn one word into the other */
const editDistance = (a: string, b: string) => {
  const rows: number[][] = []
  for (let i = 0; i <= a.length; i += 1) rows.push(Array.from({ length: b.length + 1 }, (_, j) => Math.max(i, j) * Number(i === 0 || j === 0)))
  const at = (i: number, j: number) => rows[i]?.[j] ?? 0
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1)
      rows[i]?.splice(j, 1, best)
    }
  }
  return at(a.length, b.length)
}

/** The provider domain a mistyped one most likely meant: gmai.com, gmial.com and gmail.con all mean gmail.com */
const findIntendedProvider = (domain: string) => {
  const dot = domain.indexOf('.')
  if (dot < 0) return null
  const name = domain.slice(0, dot)
  const rest = domain.slice(dot + 1)
  for (const provider of PROVIDERS) {
    if (domain === provider.domain) return null
    if (name === provider.name) {
      if (MISTYPED_COM.has(rest)) return provider.domain
      continue
    }
    if (LOOKALIKE_REAL_NAMES.has(name)) continue
    const allowed = provider.name.length <= 6 ? 1 : 2
    if (editDistance(name, provider.name) <= allowed) return provider.domain
  }
  return null
}

const LOOKUP_TIMEOUT_MS = 3000

/** The answers that mean the domain doesn't exist or publishes no address */
const MISSING_CODES = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN'])

/** Looks a domain up; true when it can receive mail, false when it surely can't, null when the lookup didn't answer */
export type DomainResolver = (domain: string) => Promise<boolean | null>

const hasCode = (error: unknown): error is { code: string } => typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'

const withTimeout = <T>(promise: Promise<T>) =>
  Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), LOOKUP_TIMEOUT_MS))])

/** Mail goes to the domain's MX hosts, or to its own address when it has none. A single "." MX means the domain takes no mail. */
const resolveWithDns: DomainResolver = async (domain) => {
  try {
    const records = await withTimeout(dns.resolveMx(domain))
    if (records === null) return null
    if (records.length > 0) return !records.every((record) => record.exchange === '' || record.exchange === '.')
  } catch (error) {
    if (!hasCode(error) || !MISSING_CODES.has(error.code)) return null
  }
  try {
    const addresses = await withTimeout(dns.resolve4(domain))
    return addresses === null ? null : addresses.length > 0
  } catch (error) {
    return hasCode(error) && MISSING_CODES.has(error.code) ? false : null
  }
}

// Tests reach no DNS: every domain passes unless a test installs its own resolver
let resolver: DomainResolver = process.env.NODE_ENV === 'test' ? async () => true : resolveWithDns

/** Replaces how domains are looked up; tests install a fake */
export const setDomainResolver = (next: DomainResolver) => {
  resolver = next
}

export type EmailDomainCheck = { result: 'OK' } | { result: 'DISPOSABLE' } | { result: 'NO_MAIL' } | { result: 'TYPO'; suggestion: string }

/** A domain that doesn't answer is let through: the confirmation email is the final check, and sign-up shouldn't fail on a slow DNS server */
export const checkEmailDomain = async (email: string): Promise<EmailDomainCheck> => {
  const at = email.lastIndexOf('@')
  const domain = email.slice(at + 1).toLowerCase()
  if (DISPOSABLE_DOMAINS.has(domain)) return { result: 'DISPOSABLE' }
  const intended = findIntendedProvider(domain)
  if (intended) return { result: 'TYPO', suggestion: `${email.slice(0, at)}@${intended}` }
  return (await resolver(domain)) === false ? { result: 'NO_MAIL' } : { result: 'OK' }
}
