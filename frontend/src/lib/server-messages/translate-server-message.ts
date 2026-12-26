import { getLocale } from '#/lib/i18n'
import { SERVER_MESSAGES_SQ } from './server-messages.sq'

const PERSON_SQ: Record<string, { name: string; of: string }> = {
  student: { name: 'nxënës', of: 'nxënësi' },
  lecturer: { name: 'ligjërues', of: 'ligjëruesi' },
  guardian: { name: 'kujdestar', of: 'kujdestari' },
}

const personSq = (noun: string) => PERSON_SQ[noun]?.name ?? noun
const personOfSq = (noun: string) => PERSON_SQ[noun]?.of ?? noun

/** Messages with values in them: the English shape, and the Albanian built from what it captured */
const PATTERNS_SQ: { pattern: RegExp; toSq: (...parts: string[]) => string }[] = [
  { pattern: /^Check the spelling\. Did you mean (.+)\?$/, toSq: (email) => `Kontrolloni drejtshkrimin. Mos keni parasysh ${email}?` },
  { pattern: /^At most (\d+)\.$/, toSq: (max) => `Më së shumti ${max}.` },
  { pattern: /^Give points out of (\d+)\.$/, toSq: (max) => `Jepni pikë nga ${max}.` },
  { pattern: /^Points can be at most (\d+)\.$/, toSq: (max) => `Pikët mund të jenë më së shumti ${max}.` },
  { pattern: /^That question is worth at most (\d+) points\.$/, toSq: (max) => `Kjo pyetje vlen më së shumti ${max} pikë.` },
  { pattern: /^A (?:hand-in|student) already has (\d+) points; the max can’t go below that\.$/, toSq: (given) => `Një nxënës ka tashmë ${given} pikë; maksimumi nuk mund të shkojë më poshtë.` },
  { pattern: /^Another student already has the number (.+)\.$/, toSq: (number) => `Një nxënës tjetër e ka tashmë numrin ${number}.` },
  { pattern: /^Restore the course (.+) first\.$/, toSq: (course) => `Riktheni fillimisht kursin ${course}.` },
  { pattern: /^This register locked at (.+)\.$/, toSq: (time) => `Ky regjistër u kyç në ${time}.` },
  { pattern: /^This register opens at (.+)\.$/, toSq: (time) => `Ky regjistër hapet në ${time}.` },
  { pattern: /^Type (.+) exactly as it is shown\.$/, toSq: (name) => `Shkruani ${name} saktësisht siç shfaqet.` },
  { pattern: /^You can record what was covered from (.+) on\.$/, toSq: (time) => `Mund të shënoni çfarë u mbulua nga ${time} e tutje.` },
  { pattern: /^This invitation is for (.+)\. Log in with that email to accept it\.$/, toSq: (email) => `Kjo ftesë është për ${email}. Hyni me atë email për ta pranuar.` },
  { pattern: /^This group has (\d+) students\. Keep at least \d+ seats, or withdraw students first\.$/, toSq: (count) => `Ky grup ka ${count} nxënës. Mbani të paktën ${count} vende, ose tërhiqni fillimisht nxënës.` },
  { pattern: /^This group has no lesson on this day at (.+)\.$/, toSq: (time) => `Ky grup nuk ka orë në këtë ditë në ${time}.` },
  { pattern: /^These dates overlap (.+)$/, toSq: (name) => `Këto data mbivendosen me ${name}` },
  { pattern: /^Several groups are called “(.+)”\. Write it as Course · Group\.$/, toSq: (name) => `Disa grupe quhen “${name}”. Shkruajeni si Kursi · Grupi.` },
  { pattern: /^There is no active group called “(.+)”\. Write it as Course · Group\.$/, toSq: (name) => `Nuk ka grup aktiv me emrin “${name}”. Shkruajeni si Kursi · Grupi.` },
  { pattern: /^This overlaps the group’s lesson at (.+)\.$/, toSq: (time) => `Kjo mbivendoset me orën e grupit në ${time}.` },
  { pattern: /^Mark the (\d+) written answers? still waiting before releasing\.$/, toSq: (count) => `Vlerësoni ${count} përgjigjet me shkrim që presin para publikimit.` },
  { pattern: /^This (student|lecturer|guardian) already has a login\.$/, toSq: (noun) => `Ky ${personSq(noun)} ka tashmë një llogari.` },
  { pattern: /^This (student|lecturer|guardian) already has a pending invitation\.$/, toSq: (noun) => `Ky ${personSq(noun)} ka tashmë një ftesë në pritje.` },
  { pattern: /^Restore this (student|lecturer|guardian) before inviting them\.$/, toSq: (noun) => `Riktheni këtë ${personSq(noun)} para se ta ftoni.` },
  { pattern: /^This (student|lecturer|guardian) record is archived\. Ask your school to restore it first\.$/, toSq: (noun) => `Kartela e këtij ${personOfSq(noun)} është arkivuar. Kërkojini shkollës ta rikthejë fillimisht.` },
  { pattern: /^This email’s account is already linked to another (student|lecturer|guardian) in your organization\.$/, toSq: (noun) => `Llogaria e këtij emaili është tashmë e lidhur me një ${personSq(noun)} tjetër në organizatën tuaj.` },
  { pattern: /^Your account is already linked to another (student|lecturer|guardian) at (.+)\.$/, toSq: (noun, org) => `Llogaria juaj është tashmë e lidhur me një ${personSq(noun)} tjetër në ${org}.` },
  { pattern: /^The (term|holiday) must fall inside the year \((.+) to (.+)\)$/, toSq: (noun, from, to) => `${noun === 'term' ? 'Semestri' : 'Pushimi'} duhet të bjerë brenda vitit (${from} deri ${to})` },
  { pattern: /^The lesson moved to (.+) falls on a holiday of this school year\. Cancel or change that move first\.$/, toSq: (moved) => `Ora e zhvendosur në ${moved} bie në një pushim të këtij viti shkollor. Anulojeni ose ndryshojeni fillimisht atë zhvendosje.` },
  { pattern: /^The lesson moved to (.+) falls outside this (term|school year)\. Cancel or change that move first\.$/, toSq: (moved, period) => `Ora e zhvendosur në ${moved} bie jashtë ${period === 'term' ? 'këtij semestri' : 'këtij viti shkollor'}. Anulojeni ose ndryshojeni fillimisht atë zhvendosje.` },
  { pattern: /^The original slot now overlaps the group’s lesson at (.+)\.$/, toSq: (time) => `Orari origjinal tani mbivendoset me orën e grupit në ${time}.` },
  { pattern: /^This overlaps the lesson moved to (.+)\. Cancel or change that move first\.$/, toSq: (moved) => `Kjo mbivendoset me orën e zhvendosur në ${moved}. Anulojeni ose ndryshojeni fillimisht atë zhvendosje.` },
  { pattern: /^This (group|course) is archived, so its materials can’t be changed\.$/, toSq: (kind) => `Ky ${kind === 'group' ? 'grup' : 'kurs'} është arkivuar, prandaj materialet e tij nuk mund të ndryshohen.` },
  { pattern: /^This group has no regular lesson on (.+) at (.+)\.$/, toSq: (day, time) => `Ky grup nuk ka orë të rregullt të ${day} në ${time}.` },
  { pattern: /^Parent: (.+)$/, toSq: (message) => `Prindi: ${translateServerMessage(message)}` },
  { pattern: /^Too many failed attempts\. Try again in (\d+) minutes?\.$/, toSq: (minutes) => `Shumë përpjekje të dështuara. Provoni përsëri pas ${minutes} ${minutes === '1' ? 'minute' : 'minutash'}.` },
]

/** Generic Albanian for whole families of messages that only name what failed or wasn't found */
const FALLBACKS_SQ: { pattern: RegExp; sq: string }[] = [
  { pattern: /^Failed to /, sq: 'Veprimi nuk u krye. Provoni përsëri.' },
  { pattern: / not found\.?$/, sq: 'Nuk u gjet. Mund të jetë hequr, ose lidhja është e vjetër.' },
  { pattern: /^(?:Unauthorized|Forbidden|Invalid token|Invalid refresh token|Token revoked|Refresh token expired)/, sq: 'Sesioni juaj nuk është më i vlefshëm. Hyni përsëri.' },
]

/**
 * A message from the server or a validation schema in the current language. English passes through; Albanian is looked up exactly,
 * then by pattern, then by family; anything unknown stays English rather than being guessed.
 */
export const translateServerMessage = (message: string): string => {
  if (getLocale() !== 'sq') return message
  const exact = SERVER_MESSAGES_SQ[message]
  if (exact) return exact
  for (const { pattern, toSq } of PATTERNS_SQ) {
    const match = pattern.exec(message)
    if (match) return toSq(...match.slice(1))
  }
  return FALLBACKS_SQ.find(({ pattern }) => pattern.test(message))?.sq ?? message
}

/** The same for a field's message that may be missing */
export const translateFieldMessage = (message: string | undefined): string | undefined => (message ? translateServerMessage(message) : undefined)
