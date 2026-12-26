import { getLocale } from '#/lib/i18n'

/** Albanian for the sidebar's section titles and page names, keyed by the English in owner-navigation.ts and admin-modules.ts */
const NAV_SQ: Record<string, string> = {
  Organization: 'Organizata',
  Overview: 'Përmbledhja',
  'Organization profile': 'Profili i organizatës',
  'Locations and departments': 'Vendndodhjet dhe departamentet',
  'Academic periods': 'Periudhat akademike',
  'Members and permissions': 'Anëtarët dhe lejet',
  'Organization settings': 'Cilësimet e organizatës',
  'Academic management': 'Menaxhimi akademik',
  Students: 'Nxënësit',
  Lecturers: 'Ligjëruesit',
  Courses: 'Kurset',
  Groups: 'Grupet',
  Timetables: 'Oraret',
  Learning: 'Mësimi',
  Lessons: 'Orët mësimore',
  'Learning materials': 'Materialet mësimore',
  Assignments: 'Detyrat',
  Tests: 'Testet',
  Attendance: 'Prezenca',
  Grades: 'Notat',
  Reports: 'Raportet',
  Finance: 'Financat',
  Payments: 'Pagesat',
  'Financial records': 'Të dhënat financiare',
  Communication: 'Komunikimi',
  Inbox: 'Mesazhet',
  Announcements: 'Njoftimet',
  'Groups & Discussions': 'Grupet & diskutimet',
  Clients: 'Klientët',
  Statistics: 'Statistikat',
  Activity: 'Aktiviteti',
  Settings: 'Cilësimet',
}

/** A sidebar label in the current language; one without an Albanian entry stays English */
export const translateNav = (label: string) => (getLocale() === 'sq' ? (NAV_SQ[label] ?? label) : label)
