import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { guessColumnFields, parseCsv, toIsoDay, toRelationship } from '@shigjetademy/shared/student-import'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'

let organizationId: string
let groupA: string

const importPath = () => `/api/organizations/${organizationId}/students/import`

const send = async ({ email = 'owner@oxford.test', rows, isDryRun = false }: { email?: string; rows: Array<Record<string, string>>; isDryRun?: boolean }) =>
  request(app).post(importPath()).set('Authorization', await loginAs(email)).send({ rows, dry_run: isDryRun })

beforeEach(async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  const registrar = await createUser({ email: 'registrar@oxford.test' })
  const lecturer = await createUser({ email: 'lecturer@oxford.test' })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: owner.id,
    members: [
      { userId: registrar.id, role: 'ADMIN', permissions: ['MANAGE_STUDENTS'] },
      { userId: lecturer.id, role: 'LECTURER' },
    ],
  })
  organizationId = organization.id
  const english = await createCourse({ organizationId, name: 'English B2' })
  const maths = await createCourse({ organizationId, name: 'Mathematics' })
  await prisma.coursePaymentPlan.create({ data: { course_id: english.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 10_000, currency: 'EUR' } })
  const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2099-06-30'), is_current: true } })
  groupA = (await prisma.group.create({ data: { organization_id: organizationId, course_id: english.id, name: 'Group A', academic_year_id: year.id, capacity: 2 } })).id
  await prisma.group.create({ data: { organization_id: organizationId, course_id: maths.id, name: 'Group A', academic_year_id: year.id } })
  await prisma.group.create({ data: { organization_id: organizationId, course_id: maths.id, name: 'Group 1', academic_year_id: year.id } })
  await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Old', last_name: 'Student', student_number: 'STU-0003' } })
  await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Drita', last_name: 'Gashi', email: 'drita@family.test' } })
})

describe('reading a spreadsheet', () => {
  it('reads commas or semicolons, quoted cells with commas, quotes and line breaks, and drops a byte order mark and blank lines', () => {
    expect(parseCsv('﻿First name,Notes\nArta,"Likes ""maths"", art"\n\nBesa,"Two\nlines"\n')).toEqual([
      ['First name', 'Notes'],
      ['Arta', 'Likes "maths", art'],
      ['Besa', 'Two\nlines'],
    ])
    expect(parseCsv('Emri;Mbiemri\r\nArta;Gashi')).toEqual([
      ['Emri', 'Mbiemri'],
      ['Arta', 'Gashi'],
    ])
  })

  it('matches English and Albanian headings to fields, and leaves out what it doesn’t know', () => {
    expect(guessColumnFields(['Emri', 'Mbiemri', 'Datëlindja', 'Email i prindit', 'Grupi', 'Favourite colour', 'Name'])).toEqual([
      'first_name',
      'last_name',
      'date_of_birth',
      'parent_email',
      'groups',
      null,
      null,
    ])
  })

  it('reads dates written day first or as ISO, and relationships in either language', () => {
    expect(['14.03.2012', '4/3/2012', '2012-3-4', '', '31.02.2012', 'soon'].map(toIsoDay)).toEqual(['2012-03-14', '2012-03-04', '2012-03-04', '', '31.02.2012', 'soon'])
    expect(['Nëna', 'father', 'Gjyshja', 'LEGAL_GUARDIAN', '', 'aunt'].map(toRelationship)).toEqual(['MOTHER', 'FATHER', 'GRANDPARENT', 'LEGAL_GUARDIAN', 'OTHER', 'OTHER'])
  })
})

describe('importing students', () => {
  it('checks every row on a dry run, saying what would happen, and changes nothing', async () => {
    const response = await send({
      isDryRun: true,
      rows: [
        { first_name: 'Arta', last_name: 'Gashi', date_of_birth: '14.03.2012', parent_first_name: 'Drita', parent_last_name: 'Gashi', parent_email: 'Drita@family.test', groups: 'English B2 · Group A' },
        { first_name: '', last_name: 'Nobody' },
      ],
    })

    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({ ready_count: 1, error_count: 1, imported_count: 0 })
    expect(response.body.data.rows[0]).toMatchObject({ row: 1, status: 'READY', student_name: 'Arta Gashi', student_number: 'STU-0004', parent: 'EXISTING', groups: ['English B2 · Group A'] })
    expect(response.body.data.rows[1]).toMatchObject({ row: 2, status: 'ERROR', errors: [{ field: 'first_name', message: 'Enter the first name.' }] })
    expect(await prisma.student.count()).toBe(1)
  })

  it('imports the rows that pass with their parents and groups, issues invoices, logs each change, and leaves the others', async () => {
    const response = await send({
      rows: [
        { first_name: 'Arta', last_name: 'Gashi', parent_first_name: 'Drita', parent_last_name: 'Gashi', parent_email: 'drita@family.test', parent_relationship: 'Nëna', groups: 'English B2 · Group A; Mathematics · Group 1' },
        { first_name: 'Besa', last_name: 'Krasniqi', student_number: 'B-1', parent_first_name: 'Ilir', parent_last_name: 'Krasniqi', parent_email: 'ilir@family.test', groups: 'Group 1' },
        { first_name: 'Dren', last_name: 'Krasniqi', parent_first_name: 'Ilir', parent_last_name: 'Krasniqi', parent_email: 'ilir@family.test' },
        { first_name: 'Era', last_name: 'Shala', date_of_birth: 'next week' },
      ],
    })

    expect(response.status).toBe(201)
    expect(response.body.data).toMatchObject({ imported_count: 3, error_count: 1 })
    expect(response.body.data.rows.map((row: { status: string; student_number: string | null }) => [row.status, row.student_number])).toEqual([
      ['IMPORTED', 'STU-0004'],
      ['IMPORTED', 'B-1'],
      ['IMPORTED', 'STU-0005'],
      ['ERROR', null],
    ])
    const arta = await prisma.student.findFirstOrThrow({ where: { first_name: 'Arta' }, include: { guardians: { include: { guardian: true } }, group_enrolments: true, invoices: true } })
    expect(arta.guardians.map((link) => [link.guardian.email, link.relationship])).toEqual([['drita@family.test', 'MOTHER']])
    expect(arta.group_enrolments).toHaveLength(2)
    expect(arta.invoices).toHaveLength(1)
    // One record for a parent of two children, and the parent already on record reused
    expect(await prisma.guardian.count()).toBe(2)
    expect(await prisma.studentGuardian.count({ where: { guardian: { email: 'ilir@family.test' } } })).toBe(2)
    const logged = await prisma.activityLog.groupBy({ by: ['action'], _count: { _all: true } })
    expect(logged.map((entry) => [entry.action, entry._count._all]).toSorted()).toEqual([
      ['GROUP_STUDENT_ENROLLED', 3],
      ['GUARDIAN_ADDED', 1],
      ['GUARDIAN_LINKED', 2],
      ['STUDENT_ADDED', 3],
    ])
  })

  it('refuses a taken or repeated number, an unknown, ambiguous or full group and an impossible date, and tells which', async () => {
    await prisma.group.update({ where: { id: groupA }, data: { capacity: 1 } })

    const response = await send({
      isDryRun: true,
      rows: [
        { first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0003' },
        { first_name: 'Besa', last_name: 'Gashi', student_number: 'X-1' },
        { first_name: 'Dren', last_name: 'Gashi', student_number: 'x-1' },
        { first_name: 'Era', last_name: 'Gashi', groups: 'Group A' },
        { first_name: 'Fjolla', last_name: 'Gashi', groups: 'Science · Group 9' },
        { first_name: 'Granit', last_name: 'Gashi', groups: 'English B2 · Group A' },
        { first_name: 'Hana', last_name: 'Gashi', groups: 'English B2 · Group A' },
        { first_name: 'Ilir', last_name: 'Gashi', date_of_birth: '31.02.2011' },
      ],
    })

    const messages = response.body.data.rows.map((row: { errors: Array<{ message: string }> }) => row.errors.map((error) => error.message).join(' '))
    expect(messages).toEqual([
      'Another student already has the number STU-0003.',
      '',
      'Another student already has the number x-1.',
      'Several groups are called “Group A”. Write it as Course · Group.',
      'There is no active group called “Science · Group 9”. Write it as Course · Group.',
      '',
      'English B2 · Group A is full.',
      'Write the date as 14.03.2012 or 2012-03-14.',
    ])
  })

  it('needs Students to import, and Guardians and Courses to add parents and groups', async () => {
    const rows = [{ first_name: 'Arta', last_name: 'Gashi', parent_first_name: 'Drita', parent_last_name: 'Gashi', groups: 'Mathematics · Group 1' }]

    expect((await send({ email: 'lecturer@oxford.test', rows })).status).toBe(403)
    const registrar = await send({ email: 'registrar@oxford.test', rows, isDryRun: true })

    expect(registrar.status).toBe(200)
    expect(registrar.body.data.rows[0].errors.map((error: { message: string }) => error.message)).toEqual(['Adding parents needs the Guardians permission.', 'Enrolling in groups needs the Courses permission.'])
    expect((await send({ email: 'registrar@oxford.test', rows: [{ first_name: 'Arta', last_name: 'Gashi' }] })).body.data.imported_count).toBe(1)
  })

  it('takes a large file, and refuses one over the limit', async () => {
    const rows = Array.from({ length: 300 }, (_, index) => ({ first_name: `Student${index}`, last_name: 'Gashi', notes: 'Imported from the old register' }))

    const response = await send({ rows, isDryRun: true })
    const tooMany = await send({ rows: Array.from({ length: 1001 }, () => ({ first_name: 'A', last_name: 'B' })), isDryRun: true })

    expect(response.status).toBe(200)
    expect(response.body.data.ready_count).toBe(300)
    expect(tooMany.status).toBe(400)
  })
})
