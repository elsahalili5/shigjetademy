// Importing students from a spreadsheet saved as CSV: reading the file, matching its columns to student fields, and the rows the server checks and imports.
// A row may also carry one parent and the groups to enrol the student in. Pure: no React, no database.
import { z } from 'zod'
import { GUARDIAN_RELATIONSHIPS } from './guardians.ts'
import type { GuardianRelationship } from './guardians.ts'

export const IMPORT_MAX_ROWS = 1000

export const IMPORT_FIELDS = [
  'first_name',
  'last_name',
  'date_of_birth',
  'student_number',
  'enrolled_on',
  'notes',
  'parent_first_name',
  'parent_last_name',
  'parent_email',
  'parent_phone',
  'parent_relationship',
  'groups',
] as const

export type ImportField = (typeof IMPORT_FIELDS)[number]

export const IMPORT_FIELD_LABELS = {
  first_name: 'First name',
  last_name: 'Last name',
  date_of_birth: 'Date of birth',
  student_number: 'Student number',
  enrolled_on: 'Enrolled on',
  notes: 'Notes',
  parent_first_name: 'Parent first name',
  parent_last_name: 'Parent last name',
  parent_email: 'Parent email',
  parent_phone: 'Parent phone',
  parent_relationship: 'Parent relationship',
  groups: 'Groups',
} as const satisfies Record<ImportField, string>

/** Headings a school's own sheet may use for each field, in English and Albanian, compared without case, accents, spaces or punctuation */
const FIELD_HEADINGS = {
  first_name: ['first name', 'firstname', 'given name', 'name', 'emri', 'emri i nxenesit'],
  last_name: ['last name', 'lastname', 'surname', 'family name', 'mbiemri'],
  date_of_birth: ['date of birth', 'dob', 'birth date', 'birthday', 'born', 'datelindja', 'data e lindjes'],
  student_number: ['student number', 'student no', 'student id', 'number', 'id', 'nr', 'numri', 'numri i nxenesit'],
  enrolled_on: ['enrolled on', 'enrolment date', 'enrollment date', 'enrolled', 'start date', 'data e regjistrimit', 'regjistruar'],
  notes: ['notes', 'note', 'comments', 'shenime', 'shenim'],
  parent_first_name: ['parent first name', 'guardian first name', 'parent name', 'guardian name', 'emri i prindit'],
  parent_last_name: ['parent last name', 'guardian last name', 'parent surname', 'mbiemri i prindit'],
  parent_email: ['parent email', 'guardian email', 'email', 'e-mail', 'email i prindit'],
  parent_phone: ['parent phone', 'guardian phone', 'phone', 'mobile', 'telefoni', 'tel'],
  parent_relationship: ['relationship', 'parent relationship', 'relation', 'lidhja', 'farefisnia'],
  groups: ['groups', 'group', 'class', 'classes', 'grupi', 'grupet', 'klasa', 'paralelja'],
} as const satisfies Record<ImportField, readonly string[]>

/** "Emri i Nxënësit" and "emri_i_nxenesit" both become "emriinxenesit" */
const normaliseHeading = (heading: string) =>
  heading
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const HEADING_LOOKUP = new Map<string, ImportField>(IMPORT_FIELDS.flatMap((field) => FIELD_HEADINGS[field].map((heading) => [normaliseHeading(heading), field] as const)))

/** The field each column holds, or null for a column to leave out; a field is matched to its first column only */
export const guessColumnFields = (headings: string[]): Array<ImportField | null> => {
  const used = new Set<ImportField>()
  return headings.map((heading) => {
    const field = HEADING_LOOKUP.get(normaliseHeading(heading))
    if (!field || used.has(field)) return null
    used.add(field)
    return field
  })
}

const DELIMITERS = [',', ';', '\t'] as const

/** Excel in much of Europe saves CSV with semicolons; the header line says which */
const detectDelimiter = (firstLine: string) => DELIMITERS.reduce((best, candidate) => (firstLine.split(candidate).length > firstLine.split(best).length ? candidate : best), DELIMITERS[0])

/**
 * The cells of a CSV file, row by row: quoted cells may hold the delimiter, line breaks and doubled quotes. A byte order mark and blank lines are dropped,
 * and every cell is trimmed.
 */
export const parseCsv = (text: string): string[][] => {
  const source = text.replace(/^﻿/, '')
  const delimiter = detectDelimiter(source.split(/\r?\n/, 1)[0] ?? '')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let isQuoted = false
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (isQuoted) {
      if (character === '"' && source[index + 1] === '"') {
        cell += '"'
        index += 1
      } else if (character === '"') {
        isQuoted = false
      } else {
        cell += character
      }
    } else if (character === '"' && cell.trim() === '') {
      isQuoted = true
      cell = ''
    } else if (character === delimiter) {
      row.push(cell.trim())
      cell = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index += 1
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += character
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.trim())
    rows.push(row)
  }
  return rows.filter((cells) => cells.some((value) => value !== ''))
}

const padded = (value: string) => value.padStart(2, '0')

const isRealDay = (day: string) => {
  const date = new Date(`${day}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
}

/**
 * A spreadsheet date as YYYY-MM-DD: 2009-03-14, or day first like 14.03.2009, 14/03/2009 and 14-3-2009, as Kosovo and Albania write them.
 * '' stays ''; anything else is returned unchanged, so the row's check reports it.
 */
export const toIsoDay = (text: string) => {
  const value = text.trim()
  if (value === '') return ''
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value)
  if (iso) {
    const day = `${iso[1]}-${padded(iso[2] ?? '')}-${padded(iso[3] ?? '')}`
    return isRealDay(day) ? day : value
  }
  const dayFirst = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(value)
  if (dayFirst) {
    const day = `${dayFirst[3]}-${padded(dayFirst[2] ?? '')}-${padded(dayFirst[1] ?? '')}`
    return isRealDay(day) ? day : value
  }
  return value
}

const RELATIONSHIP_WORDS = {
  MOTHER: ['mother', 'mom', 'mum', 'mama', 'nena', 'nene'],
  FATHER: ['father', 'dad', 'babai', 'baba', 'ati'],
  LEGAL_GUARDIAN: ['legal guardian', 'guardian', 'kujdestar', 'kujdestari'],
  GRANDPARENT: ['grandparent', 'grandmother', 'grandfather', 'gjyshi', 'gjyshja', 'gjysh', 'gjyshe'],
  OTHER: ['other', 'tjeter'],
} as const satisfies Record<GuardianRelationship, readonly string[]>

/** "Mother", "nëna" or "MOTHER" as MOTHER; blank or unknown as OTHER */
export const toRelationship = (text: string): GuardianRelationship => {
  const word = normaliseHeading(text)
  if (word === '') return 'OTHER'
  const match = GUARDIAN_RELATIONSHIPS.find((relationship) => relationship === text.trim().toUpperCase() || RELATIONSHIP_WORDS[relationship].some((candidate) => normaliseHeading(candidate) === word))
  return match ?? 'OTHER'
}

/** "English B2 · Group A; Maths · Group 1" as its two group names, each "Course · Group" or a group's name alone */
export const splitGroups = (text: string) =>
  text
    .split(/[;|\n]/)
    .map((name) => name.trim())
    .filter((name) => name !== '')

/** One row as sent to the server: every field a string, '' when the column is missing or empty */
const cell = z.string().max(500, 'Keep each cell under 500 characters.').default('')

export const importStudentRowSchema = z.object({
  first_name: cell,
  last_name: cell,
  date_of_birth: cell,
  student_number: cell,
  enrolled_on: cell,
  notes: cell,
  parent_first_name: cell,
  parent_last_name: cell,
  parent_email: cell,
  parent_phone: cell,
  parent_relationship: cell,
  groups: cell,
} satisfies Record<ImportField, typeof cell>)

export type ImportStudentRow = z.infer<typeof importStudentRowSchema>

export const importStudentsSchema = z.object({
  rows: z.array(importStudentRowSchema).min(1, 'The file has no students in it.').max(IMPORT_MAX_ROWS, `Import at most ${IMPORT_MAX_ROWS} students at a time.`),
  /** Checks every row and reports what would happen, changing nothing */
  dry_run: z.boolean(),
})

export type ImportStudentsInput = z.infer<typeof importStudentsSchema>

export type ImportRowStatus = 'READY' | 'IMPORTED' | 'ERROR'

/** What happened, or would happen, to one row of the file */
export type ImportRowResult = {
  /** The row's place among the student rows, from 1 */
  row: number
  status: ImportRowStatus
  /** "Arta Gashi", or what the row has of the name */
  student_name: string
  /** The number given, or the one the student gets */
  student_number: string | null
  /** Why the row can't be imported, each tied to the field it is about */
  errors: Array<{ field: ImportField; message: string }>
  /** NEW for a parent the import adds; EXISTING for one already on record, or added by an earlier row, matched by email; null without one */
  parent: 'NEW' | 'EXISTING' | null
  /** The groups the student is, or would be, enrolled in, as "Course · Group" */
  groups: string[]
}

export type ImportStudentsResult = {
  rows: ImportRowResult[]
  ready_count: number
  error_count: number
  imported_count: number
}

/** The template schools download: every column, with one example row */
export const IMPORT_TEMPLATE_CSV = [
  IMPORT_FIELDS.map((field) => IMPORT_FIELD_LABELS[field]).join(','),
  'Arta,Gashi,14.03.2012,,01.09.2026,,Drita,Gashi,drita@example.com,+383 44 123 456,Mother,English B2 · Group A',
].join('\n')
