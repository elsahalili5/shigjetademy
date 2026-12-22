// Imports students from a school's spreadsheet: each row is a student, optionally with one parent and the groups to enrol them in. Every row is checked with the
// same rules as the forms. A dry run reports what would happen and changes nothing; the import adds the rows that pass in one transaction and leaves the others
// for the school to fix, so a bad row never blocks the good ones. Each student, parent and enrolment is logged as if added by hand, and enrolling issues invoices.
import type { Prisma } from '@generated/prisma/client.ts'
import { guardianSchema, getGuardianName } from '@shigjetademy/shared/guardians'
import type { GuardianInput } from '@shigjetademy/shared/guardians'
import { IMPORT_FIELDS, splitGroups, toIsoDay, toRelationship } from '@shigjetademy/shared/student-import'
import type { ImportField, ImportRowResult, ImportStudentRow, ImportStudentsResult } from '@shigjetademy/shared/student-import'
import { createStudentSchema, getStudentName } from '@shigjetademy/shared/students'
import type { CreateStudentInput } from '@shigjetademy/shared/students'
import { toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { lockOrganization } from '@lib/organization-lock.ts'
import { prisma } from '@lib/prisma.ts'
import { activeEnrolments } from '@modules/groups/group-selects.ts'
import { issueInvoicesForEnrolment } from '@modules/payments/invoice-issuing.ts'
import { nextStudentNumber } from './students.service.ts'

/** Hundreds of rows with their parents, enrolments and invoices take longer than a form's transaction is allowed */
const IMPORT_TIMEOUT_MS = 120_000

const STUDENT_NUMBER_PREFIX = 'STU-'

const STUDENT_NUMBER_DIGITS = 4

type ImportPermissions = {
  /** MANAGE_GUARDIANS: the rows may add parents */
  canAddParents: boolean
  /** MANAGE_COURSES: the rows may enrol students in groups */
  canEnrol: boolean
}

type ImportStudentsParams = {
  organizationId: string
  actorId: string
  rows: ImportStudentRow[]
  isDryRun: boolean
  permissions: ImportPermissions
}

type GroupOption = { id: string; label: string; capacity: number | null; seatsTaken: number; hasYearEnded: boolean }

/** "English B2 · Group A", "english b2 - group a" and "EnglishB2/GroupA" read the same */
const toKey = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

const UNREADABLE_DATE = 'Write the date as 14.03.2012 or 2012-03-14.'

const isImportField = (value: unknown): value is ImportField => IMPORT_FIELDS.some((field) => field === value)

type CheckedRow = {
  result: ImportRowResult
  student: CreateStudentInput | null
  parent: GuardianInput | null
  groups: GroupOption[]
}

type Context = {
  today: string
  takenNumbers: Set<string>
  /** Emails of parents already on record, or added by an earlier row of the file */
  knownParentEmails: Set<string>
  /** Active groups, by "course group" and, when the name is unique, by group name alone */
  groupsByKey: Map<string, GroupOption | 'AMBIGUOUS'>
  permissions: ImportPermissions
  nextNumber: () => string
}

const loadContext = async ({ tx, organizationId, permissions }: { tx: Prisma.TransactionClient; organizationId: string; permissions: ImportPermissions }): Promise<Context> => {
  const [today, students, parents, groups, firstFreeNumber] = await Promise.all([
    getOrganizationToday({ db: tx, organizationId }),
    tx.student.findMany({ where: { organization_id: organizationId }, select: { student_number: true } }),
    tx.guardian.findMany({ where: { organization_id: organizationId, email: { not: null } }, select: { email: true } }),
    tx.group.findMany({
      where: { organization_id: organizationId, status: 'ACTIVE' },
      select: { id: true, name: true, capacity: true, course: { select: { name: true } }, academic_year: { select: { end_date: true } }, _count: { select: { enrolments: { where: activeEnrolments } } } },
    }),
    nextStudentNumber({ tx, organizationId }),
  ])
  const groupsByKey = new Map<string, GroupOption | 'AMBIGUOUS'>()
  for (const group of groups) {
    const option: GroupOption = { id: group.id, label: `${group.course.name} · ${group.name}`, capacity: group.capacity, seatsTaken: group._count.enrolments, hasYearEnded: toDay(group.academic_year.end_date) < today }
    groupsByKey.set(toKey(`${group.course.name}${group.name}`), option)
    const nameKey = toKey(group.name)
    groupsByKey.set(nameKey, groupsByKey.has(nameKey) ? 'AMBIGUOUS' : option)
  }
  const takenNumbers = new Set(students.map((student) => student.student_number.toLowerCase()))
  let counter = Number(firstFreeNumber.slice(STUDENT_NUMBER_PREFIX.length))
  const nextNumber = () => {
    let candidate = `${STUDENT_NUMBER_PREFIX}${String(counter).padStart(STUDENT_NUMBER_DIGITS, '0')}`
    while (takenNumbers.has(candidate.toLowerCase())) {
      counter += 1
      candidate = `${STUDENT_NUMBER_PREFIX}${String(counter).padStart(STUDENT_NUMBER_DIGITS, '0')}`
    }
    counter += 1
    takenNumbers.add(candidate.toLowerCase())
    return candidate
  }
  const knownParentEmails = new Set(parents.flatMap((parent) => (parent.email ? [parent.email] : [])))
  return { today, takenNumbers, knownParentEmails, groupsByKey, permissions, nextNumber }
}

const hasParentData = (row: ImportStudentRow) => [row.parent_first_name, row.parent_last_name, row.parent_email, row.parent_phone].some((value) => value.trim() !== '')

/** Checks one row against the forms' rules and what the file's earlier rows already took: numbers, seats and parents */
const checkRow = ({ row, index, context }: { row: ImportStudentRow; index: number; context: Context }): CheckedRow => {
  const errors: ImportRowResult['errors'] = []
  const studentName = [row.first_name, row.last_name].map((part) => part.trim()).filter(Boolean).join(' ') || `Row ${index + 1}`

  // A date that can't be read is one clear error; checking it further would only add confusing ones about its order
  const readDay = (field: 'date_of_birth' | 'enrolled_on') => {
    const day = toIsoDay(row[field])
    if (day === '' || ISO_DAY.test(day)) return day
    errors.push({ field, message: UNREADABLE_DATE })
    return ''
  }
  const dateOfBirth = readDay('date_of_birth')
  const enrolledOn = readDay('enrolled_on') || context.today
  const studentCheck = createStudentSchema.safeParse({
    first_name: row.first_name,
    last_name: row.last_name,
    date_of_birth: dateOfBirth,
    student_number: row.student_number,
    enrolled_on: enrolledOn,
    notes: row.notes,
  })
  if (!studentCheck.success) {
    for (const issue of studentCheck.error.issues) {
      const field = issue.path[0]
      errors.push({ field: isImportField(field) ? field : 'first_name', message: issue.message })
    }
  }
  const givenNumber = row.student_number.trim()
  if (givenNumber && context.takenNumbers.has(givenNumber.toLowerCase())) {
    errors.push({ field: 'student_number', message: `Another student already has the number ${givenNumber}.` })
  }

  let parent: GuardianInput | null = null
  let parentKind: ImportRowResult['parent'] = null
  if (hasParentData(row)) {
    if (!context.permissions.canAddParents) {
      errors.push({ field: 'parent_first_name', message: 'Adding parents needs the Guardians permission.' })
    } else {
      const parentCheck = guardianSchema.safeParse({
        first_name: row.parent_first_name,
        last_name: row.parent_last_name,
        email: row.parent_email.trim().toLowerCase(),
        phone: row.parent_phone,
        relationship: toRelationship(row.parent_relationship),
      })
      if (parentCheck.success) {
        parent = parentCheck.data
        parentKind = parent.email && context.knownParentEmails.has(parent.email) ? 'EXISTING' : 'NEW'
      } else {
        for (const issue of parentCheck.error.issues) {
          const field = `parent_${String(issue.path[0])}`
          errors.push({ field: isImportField(field) ? field : 'parent_first_name', message: `Parent: ${issue.message}` })
        }
      }
    }
  }

  const groups: GroupOption[] = []
  const groupNames = splitGroups(row.groups)
  if (groupNames.length > 0 && !context.permissions.canEnrol) {
    errors.push({ field: 'groups', message: 'Enrolling in groups needs the Courses permission.' })
  } else {
    for (const name of groupNames) {
      const group = context.groupsByKey.get(toKey(name))
      if (!group) errors.push({ field: 'groups', message: `There is no active group called “${name}”. Write it as Course · Group.` })
      else if (group === 'AMBIGUOUS') errors.push({ field: 'groups', message: `Several groups are called “${name}”. Write it as Course · Group.` })
      else if (group.hasYearEnded) errors.push({ field: 'groups', message: `${group.label}’s school year has ended, so it can’t take new students.` })
      else if (group.capacity !== null && group.seatsTaken >= group.capacity) errors.push({ field: 'groups', message: `${group.label} is full.` })
      else if (!groups.includes(group)) groups.push(group)
    }
  }

  const isReady = errors.length === 0 && studentCheck.success
  // Only a row that will be imported takes its number, seats and parent, so the rows after it are checked against what is really left
  let studentNumber: string | null = givenNumber || null
  if (isReady) {
    studentNumber = givenNumber || context.nextNumber()
    context.takenNumbers.add(studentNumber.toLowerCase())
    for (const group of groups) group.seatsTaken += 1
    if (parent?.email) context.knownParentEmails.add(parent.email)
  }
  return {
    result: { row: index + 1, status: isReady ? 'READY' : 'ERROR', student_name: studentName, student_number: studentNumber, errors, parent: parentKind, groups: groups.map((group) => group.label) },
    student: isReady ? { ...studentCheck.data, student_number: studentNumber ?? '' } : null,
    parent,
    groups,
  }
}

const summarise = (rows: ImportRowResult[]): ImportStudentsResult => ({
  rows,
  ready_count: rows.filter((row) => row.status === 'READY').length,
  error_count: rows.filter((row) => row.status === 'ERROR').length,
  imported_count: rows.filter((row) => row.status === 'IMPORTED').length,
})

type ImportRowParams = {
  tx: Prisma.TransactionClient
  organizationId: string
  actorId: string
  today: string
  checked: CheckedRow
  /** Parents added earlier in this import, by email, so one parent of several children is one record */
  createdParents: Map<string, string>
}

const importRow = async ({ tx, organizationId, actorId, today, checked, createdParents }: ImportRowParams) => {
  const { student: data, parent, groups } = checked
  if (!data) return
  const student = await tx.student.create({
    data: {
      organization_id: organizationId,
      first_name: data.first_name,
      last_name: data.last_name,
      date_of_birth: data.date_of_birth ? toDate(data.date_of_birth) : null,
      enrolled_on: toDate(data.enrolled_on),
      student_number: data.student_number,
      notes: data.notes || null,
    },
    select: { id: true, first_name: true, last_name: true },
  })
  const studentName = getStudentName(student)
  await tx.activityLog.create({ data: { actor_id: actorId, action: 'STUDENT_ADDED', organization_id: organizationId, subject_name: studentName } })

  if (parent) {
    const known = parent.email ? (createdParents.get(parent.email) ?? (await tx.guardian.findFirst({ where: { organization_id: organizationId, email: parent.email }, select: { id: true } }))?.id) : undefined
    const guardianId =
      known ??
      (await tx.guardian.create({ data: { organization_id: organizationId, first_name: parent.first_name, last_name: parent.last_name, email: parent.email || null, phone: parent.phone || null }, select: { id: true } })).id
    if (!known && parent.email) createdParents.set(parent.email, guardianId)
    await tx.studentGuardian.create({ data: { student_id: student.id, guardian_id: guardianId, relationship: parent.relationship } })
    const parentName = getGuardianName(parent)
    await tx.activityLog.create({
      data: known
        ? { actor_id: actorId, action: 'GUARDIAN_LINKED', organization_id: organizationId, subject_name: `${parentName} to ${studentName}` }
        : { actor_id: actorId, action: 'GUARDIAN_ADDED', organization_id: organizationId, subject_name: `${parentName} for ${studentName}` },
    })
  }

  for (const group of groups) {
    const enrolment = await tx.groupEnrolment.create({ data: { group_id: group.id, student_id: student.id, enrolled_on: toDate(today) }, select: { id: true } })
    await tx.activityLog.create({ data: { actor_id: actorId, action: 'GROUP_STUDENT_ENROLLED', organization_id: organizationId, subject_name: `${studentName} in ${group.label}` } })
    await issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today })
  }
}

/** Checks every row, and unless it is a dry run, imports those that pass. Rows are checked in the file's order, so the first of two rows claiming one number wins. */
export const importStudents = ({ organizationId, actorId, rows, isDryRun, permissions }: ImportStudentsParams): Promise<ImportStudentsResult> =>
  prisma.$transaction(
    async (tx) => {
      await lockOrganization({ tx, organizationId })
      const context = await loadContext({ tx, organizationId, permissions })
      const checked = rows.map((row, index) => checkRow({ row, index, context }))
      if (isDryRun) return summarise(checked.map((row) => row.result))
      const createdParents = new Map<string, string>()
      for (const row of checked) {
        if (row.result.status !== 'READY') continue
        await importRow({ tx, organizationId, actorId, today: context.today, checked: row, createdParents })
        row.result.status = 'IMPORTED'
      }
      return summarise(checked.map((row) => row.result))
    },
    { timeout: IMPORT_TIMEOUT_MS },
  )
