import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { StudentDocument } from '@shigjetademy/shared/student-documents'
import { app } from '../../app.ts'
import { addDays } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'

type MemberKey = 'owner' | 'admin' | 'clerk' | 'arben' | 'alba' | 'besa' | 'drita'

const ROLE_OF: Record<MemberKey, 'OWNER' | 'ADMIN' | 'LECTURER' | 'STUDENT' | 'GUARDIAN'> = {
  owner: 'OWNER',
  admin: 'ADMIN',
  clerk: 'ADMIN',
  arben: 'LECTURER',
  alba: 'STUDENT',
  besa: 'STUDENT',
  drita: 'GUARDIAN',
}

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const emailOf = (key: MemberKey) => `${key}@oxford.test`

let organizationId: string
const studentIds = {} as Record<'alba' | 'besa', string>

const PDF = { buffer: Buffer.from('%PDF-1.7\nhello'), filename: 'Passport scan.pdf', contentType: 'application/pdf' }

type UploadParams = {
  key: MemberKey
  path: string
  file?: { buffer: Buffer; filename: string; contentType: string }
  fields?: Record<string, string>
}

const upload = async ({ key, path: route, file = PDF, fields = {} }: UploadParams) => {
  const call = request(app).post(`/api/organizations/${organizationId}${route}`).set('Authorization', await loginAs(emailOf(key)))
  for (const [name, value] of Object.entries({ kind: 'ID', note: 'Passport', expires_on: '', ...fields })) call.field(name, value)
  return call.attach('file', file.buffer, { filename: file.filename, contentType: file.contentType })
}

const get = async ({ key, path: route }: { key: MemberKey; path: string }) => request(app).get(`/api/organizations/${organizationId}${route}`).set('Authorization', await loginAs(emailOf(key)))

const staffPath = (student: 'alba' | 'besa' = 'alba') => `/students/${studentIds[student]}/documents`

const uploadOk = async (params: UploadParams) => {
  const response = await upload(params)
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data as StudentDocument
}

const listOf = async (params: { key: MemberKey; path: string }) => {
  const response = await get(params)
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data as StudentDocument[]
}

const storedFiles = async () => readdir(process.env.STUDENT_DOCUMENTS_DIR ?? '').catch(() => [])

beforeAll(async () => {
  process.env.STUDENT_DOCUMENTS_DIR = await mkdtemp(path.join(tmpdir(), 'student-documents-test-'))
})

afterAll(async () => {
  await rm(process.env.STUDENT_DOCUMENTS_DIR ?? '', { recursive: true, force: true })
  delete process.env.STUDENT_DOCUMENTS_DIR
})

beforeEach(async () => {
  await rm(process.env.STUDENT_DOCUMENTS_DIR ?? '', { recursive: true, force: true })
  const users = {} as Record<MemberKey, { id: string }>
  for (const key of MEMBER_KEYS) {
    users[key] = await createUser({ email: emailOf(key) })
    await prisma.user.update({ where: { id: users[key].id }, data: { first_name: key[0].toUpperCase() + key.slice(1), last_name: 'Person' } })
  }
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key], permissions: key === 'admin' ? ['MANAGE_STUDENTS'] : [] })),
  })
  organizationId = organization.id
  const studentOf = async (key: 'alba' | 'besa', number: string) =>
    (await prisma.student.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', student_number: number, user_id: users[key].id } })).id
  studentIds.alba = await studentOf('alba', 'STU-1')
  studentIds.besa = await studentOf('besa', 'STU-2')
  const guardian = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Drita', last_name: 'Person', email: emailOf('drita'), user_id: users.drita.id } })
  await prisma.studentGuardian.create({ data: { guardian_id: guardian.id, student_id: studentIds.alba, relationship: 'MOTHER' } })
})

describe('student documents: staff', () => {
  it('uploads a document with its type, note and expiry, lists it newest first and downloads it', async () => {
    await uploadOk({ key: 'owner', path: staffPath(), fields: { kind: 'CERTIFICATE', note: '', expires_on: '' } })
    const id = await uploadOk({ key: 'admin', path: staffPath(), fields: { expires_on: '2030-01-31' } })

    const documents = await listOf({ key: 'owner', path: staffPath() })
    const download = await get({ key: 'owner', path: `${staffPath()}/${id.id}/download` })

    expect(documents.map((document) => [document.kind, document.note, document.expires_on, document.expiry, document.is_family_upload, document.can_edit])).toEqual([
      ['ID', 'Passport', '2030-01-31', 'VALID', false, true],
      ['CERTIFICATE', null, null, 'NONE', false, true],
    ])
    expect(documents[0]).toMatchObject({ file_name: 'Passport scan.pdf', file_type: 'application/pdf', uploaded_by: { first_name: 'Admin', last_name: 'Person' } })
    expect(download.status).toBe(200)
    expect(download.headers['content-disposition']).toContain('Passport scan.pdf')
    expect(download.headers['x-content-type-options']).toBe('nosniff')
  })

  it('marks a document expired after its day and expiring soon within 30 days', async () => {
    const today = await getOrganizationToday({ db: prisma, organizationId })
    await uploadOk({ key: 'owner', path: staffPath(), fields: { expires_on: addDays({ day: today, days: -1 }) } })
    await uploadOk({ key: 'owner', path: staffPath(), fields: { expires_on: addDays({ day: today, days: 30 }) } })
    await uploadOk({ key: 'owner', path: staffPath(), fields: { expires_on: addDays({ day: today, days: 31 }) } })

    const documents = await listOf({ key: 'owner', path: staffPath() })

    expect(documents.map((document) => document.expiry).toSorted()).toEqual(['EXPIRED', 'EXPIRES_SOON', 'VALID'])
  })

  it('refuses a file of the wrong type or with a bad type field, and keeps no file behind', async () => {
    const exe = await upload({ key: 'owner', path: staffPath(), file: { buffer: Buffer.from('MZ'), filename: 'virus.exe', contentType: 'application/octet-stream' } })
    const badKind = await upload({ key: 'owner', path: staffPath(), fields: { kind: 'PASSPORT' } })

    expect(exe.status).toBe(400)
    expect(exe.body.error).toBe('Upload a PDF, an image (JPG, PNG or WebP) or a Word file.')
    expect(badKind.status).toBe(400)
    expect(badKind.body.details.fieldErrors).toHaveProperty('kind')
    expect(await storedFiles()).toEqual([])
    expect(await prisma.studentDocument.count()).toBe(0)
  })

  it('changes a document’s details and removes it with its file', async () => {
    const document = await uploadOk({ key: 'owner', path: staffPath() })
    const edited = await request(app)
      .put(`/api/organizations/${organizationId}${staffPath()}/${document.id}`)
      .set('Authorization', await loginAs(emailOf('owner')))
      .send({ kind: 'MEDICAL', note: 'Allergy form', expires_on: '' })
    expect(edited.body.data).toMatchObject({ kind: 'MEDICAL', note: 'Allergy form', expires_on: null })
    expect(await storedFiles()).toHaveLength(1)

    const removed = await request(app).delete(`/api/organizations/${organizationId}${staffPath()}/${document.id}`).set('Authorization', await loginAs(emailOf('owner')))

    expect(removed.status).toBe(200)
    expect(await prisma.studentDocument.count()).toBe(0)
    expect(await storedFiles()).toEqual([])
  })

  it('keeps documents from admins without Students, lecturers, and documents of another student', async () => {
    const document = await uploadOk({ key: 'owner', path: staffPath() })

    expect((await get({ key: 'clerk', path: staffPath() })).status).toBe(403)
    expect((await get({ key: 'arben', path: staffPath() })).status).toBe(403)
    expect((await get({ key: 'owner', path: `${staffPath('besa')}/${document.id}/download` })).status).toBe(404)
    expect((await get({ key: 'owner', path: '/students/00000000-0000-4000-8000-000000000009/documents' })).status).toBe(404)
  })
})

describe('student documents: families', () => {
  it('lets a student read and add their own, marked as a family upload they can’t change', async () => {
    await uploadOk({ key: 'owner', path: staffPath() })
    const added = await uploadOk({ key: 'alba', path: '/me/documents', fields: { kind: 'CERTIFICATE', note: 'Swimming', expires_on: '' } })

    const mine = await listOf({ key: 'alba', path: '/me/documents' })
    const download = await get({ key: 'alba', path: `/me/documents/${added.id}/download` })

    expect(added).toMatchObject({ is_family_upload: true, can_edit: false, uploaded_by: { first_name: 'Alba' } })
    expect(mine).toHaveLength(2)
    expect(mine.every((document) => !document.can_edit)).toBe(true)
    expect(download.status).toBe(200)
    expect(await listOf({ key: 'besa', path: '/me/documents' })).toEqual([])
    expect((await get({ key: 'besa', path: `/me/documents/${added.id}/download` })).status).toBe(404)
  })

  it('lets a guardian read and add a linked child’s, and not another child’s', async () => {
    await uploadOk({ key: 'owner', path: staffPath() })
    const childPath = `/me/children/${studentIds.alba}/documents`

    const added = await uploadOk({ key: 'drita', path: childPath, fields: { kind: 'ENROLMENT_FORM', note: '', expires_on: '' } })
    const theirs = await listOf({ key: 'drita', path: childPath })

    expect(added).toMatchObject({ is_family_upload: true, uploaded_by: { first_name: 'Drita' } })
    expect(theirs).toHaveLength(2)
    expect((await get({ key: 'drita', path: `/me/children/${studentIds.besa}/documents` })).status).toBe(404)
    expect((await get({ key: 'drita', path: `${childPath}/${added.id}/download` })).status).toBe(200)
  })

  it('refuses the family routes to staff and lecturers, and staff routes to families', async () => {
    expect((await get({ key: 'owner', path: '/me/documents' })).status).toBe(403)
    expect((await get({ key: 'arben', path: '/me/documents' })).status).toBe(403)
    expect((await get({ key: 'alba', path: staffPath() })).status).toBe(403)
    expect((await get({ key: 'drita', path: staffPath() })).status).toBe(403)
  })
})
