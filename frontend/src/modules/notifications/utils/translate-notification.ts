import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { getLocale } from '#/lib/i18n'

type NotificationText = Pick<NotificationItem, 'title' | 'body'>

/** Swaps an English prefix the server wrote for its Albanian; text that doesn't match stays as it is */
const swap = (text: string, pattern: RegExp, toSq: (...parts: string[]) => string): string => {
  const match = pattern.exec(text)
  return match ? toSq(...match.slice(1)) : text
}

const toSq = ({ type, title, body }: NotificationItem): NotificationText => {
  switch (type) {
    case 'ANNOUNCEMENT':
      return { title: swap(title, /^New announcement: (.+)$/s, (name) => `Njoftim i ri: ${name}`), body }
    case 'INBOX_MESSAGE':
      return { title: swap(title, /^New message from (.+)$/s, (sender) => `Mesazh i ri nga ${sender}`), body }
    case 'ASSIGNMENT':
      return { title: swap(title, /^New assignment: (.+)$/s, (name) => `Detyrë e re: ${name}`), body: swap(body, /^Set for (.+)\.$/s, (group) => `Caktuar për ${group}.`) }
    case 'TEST':
      return { title: swap(title, /^New test: (.+)$/s, (name) => `Test i ri: ${name}`), body: swap(body, /^Set for (.+)\.$/s, (group) => `Caktuar për ${group}.`) }
    case 'ASSIGNMENT_MARKED':
      return { title: swap(title, /^Marked: (.+)$/s, (name) => `Vlerësuar: ${name}`), body: swap(body, /^(.+)’s hand-in has a mark\.$/s, (student) => `Dorëzimi i ${student} ka një vlerësim.`) }
    case 'TEST_RESULT':
      return { title: swap(title, /^Result: (.+)$/s, (name) => `Rezultati: ${name}`), body: swap(body, /^(.+)’s test result is in\.$/s, (student) => `Rezultati i testit të ${student} është gati.`) }
    case 'INVOICE_ISSUED':
      return {
        title: swap(title, /^New invoice: (.+)$/s, (name) => `Faturë e re: ${name}`),
        body: swap(body, /^(.+) for (.+), due (.+)\.$/s, (amount, student, due) => `${amount} për ${student}, afati ${due}.`),
      }
    case 'ABSENCE':
      return {
        title: swap(title, /^Absent: (.+)$/s, (student) => `Mungon: ${student}`),
        body: swap(body, /^Marked absent from (.+) on (.+) at (.+)\.$/s, (lesson, day, time) => `Shënuar si mungues në ${lesson}, më ${day} në orën ${time}.`),
      }
    case 'CERTIFICATE_ISSUED':
      return {
        title: swap(title, /^Certificate: (.+)$/s, (course) => `Certifikata: ${course}`),
        body: swap(body, /^(.+)’s certificate of completion is ready to open and download\.$/s, (student) => `Certifikata e përfundimit e ${student} është gati për ta hapur dhe shkarkuar.`),
      }
    case 'PLATFORM_MESSAGE':
      return { title: swap(title, /^Message from Shigjetademy: (.+)$/s, (subject) => `Mesazh nga Shigjetademy: ${subject}`), body }
    default: {
      const unhandled: never = type
      return unhandled
    }
  }
}

/** A stored notification's title and body in the current language; the server writes them in English */
export const translateNotification = (notification: NotificationItem): NotificationText =>
  getLocale() === 'sq' ? toSq(notification) : { title: notification.title, body: notification.body }
