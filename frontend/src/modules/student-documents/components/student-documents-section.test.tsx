import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { StudentDocument } from '@shigjetademy/shared/student-documents'
import type { StudentRosterDetail } from '@shigjetademy/shared/student-roster'
import type { MySchool } from '@shigjetademy/shared/students'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const STUDENT_ID = 'student-1'

const STAFF_DOCUMENTS = `*/api/organizations/org-1/students/${STUDENT_ID}/documents`

const DETAIL: StudentRosterDetail = { student: { id: STUDENT_ID, first_name: 'Alba', last_name: 'Gashi' }, groups: [], attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } }

const PASSPORT: StudentDocument = {
  id: 'doc-1',
  kind: 'ID',
  note: 'Passport',
  expires_on: '2026-12-01',
  expiry: 'EXPIRED',
  file_name: 'passport.pdf',
  file_type: 'application/pdf',
  file_size: 2048,
  uploaded_by: { first_name: 'Owner', last_name: 'One' },
  is_family_upload: false,
  created_at: '2026-11-01T10:00:00.000Z',
  can_edit: true,
}

const SWIMMING: StudentDocument = {
  ...PASSPORT,
  id: 'doc-2',
  kind: 'CERTIFICATE',
  note: 'Swimming level 2',
  expires_on: null,
  expiry: 'NONE',
  file_name: 'swimming.jpg',
  file_type: 'image/jpeg',
  uploaded_by: { first_name: 'Alba', last_name: 'Gashi' },
  is_family_upload: true,
}

const STUDENT_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-9', role: 'STUDENT', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const MY_SCHOOL: MySchool = {
  organization: { id: 'org-1', name: 'Oxford Academy' },
  student: { first_name: 'Alba', last_name: 'Gashi', student_number: 'STU-0007' },
  academic_year: null,
  term: null,
  groups: [],
  rescheduled_lessons: [],
}

const serveStaffPage = (documents: StudentDocument[]) => {
  server.use(
    http.get(`*/api/organizations/org-1/my-students/${STUDENT_ID}`, () => HttpResponse.json({ data: DETAIL })),
    http.get('*/api/organizations/org-1/guardians*', () => HttpResponse.json({ data: [] })),
    http.get(`*/api/organizations/org-1/students/${STUDENT_ID}/guardians`, () => HttpResponse.json({ data: [] })),
    http.get(STAFF_DOCUMENTS, () => HttpResponse.json({ data: documents })),
  )
}

describe('student documents: staff', () => {
  it('lists documents with their type, note, expiry and who added them', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serveStaffPage([PASSPORT, SWIMMING])
    renderRoute(`/dashboard/students/${STUDENT_ID}`)

    const list = within(await screen.findByRole('list', { name: 'Documents' }))
    const [passport, swimming] = list.getAllByRole('listitem')
    expect(passport).toHaveTextContent('ID')
    expect(passport).toHaveTextContent('Passport')
    expect(passport).toHaveTextContent('Expired 1 Dec 2026')
    expect(passport).toHaveTextContent('passport.pdf · 2 kB')
    expect(swimming).toHaveTextContent('From family')
    expect(within(passport ?? document.body).getByRole('button', { name: 'Edit passport.pdf' })).toBeInTheDocument()
  })

  it('uploads a document with its type, note and expiry, after checking the file', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serveStaffPage([])
    let sent = ''
    server.use(
      http.post(STAFF_DOCUMENTS, async ({ request }) => {
        sent = await request.text()
        return HttpResponse.json({ data: { ...PASSPORT, id: 'doc-new', expiry: 'VALID', expires_on: '2030-01-31' } }, { status: 201 })
      }),
    )
    const { user } = renderRoute(`/dashboard/students/${STUDENT_ID}`)

    await user.click(await screen.findByRole('button', { name: 'Upload document' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Upload document' }))
    await user.click(dialog.getByRole('button', { name: 'Upload' }))
    expect(await dialog.findByText('Choose a file to upload.')).toBeInTheDocument()

    await user.upload(dialog.getByLabelText('File'), new File(['%PDF'], 'passport.pdf', { type: 'application/pdf' }))
    await user.type(dialog.getByLabelText(/Note/), 'Passport')
    await user.type(dialog.getByLabelText(/Expires on/), '2030-01-31')
    await user.click(dialog.getByRole('button', { name: 'Upload' }))

    await waitFor(() => expect(sent).not.toBe(''))
    const fieldOf = (name: string) => new RegExp(`name="${name}"\r\n\r\n([^\r]*)\r\n`).exec(sent)?.[1]
    expect(fieldOf('kind')).toBe('ID')
    expect(fieldOf('note')).toBe('Passport')
    expect(fieldOf('expires_on')).toBe('2030-01-31')
    expect(sent).toContain('name="file"; filename="passport.pdf"')
    expect(await screen.findByText(/Expires 31 Jan 2030/)).toBeInTheDocument()
  })

  it('removes a document after a confirm', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serveStaffPage([PASSPORT])
    server.use(http.delete(`${STAFF_DOCUMENTS}/doc-1`, () => HttpResponse.json({ data: { id: 'doc-1' } })))
    const { user } = renderRoute(`/dashboard/students/${STUDENT_ID}`)

    await user.click(await screen.findByRole('button', { name: 'Remove passport.pdf' }))
    await user.click(within(screen.getByRole('group', { name: 'Remove passport.pdf' })).getByRole('button', { name: 'Remove' }))

    expect(await screen.findByText('No documents yet.')).toBeInTheDocument()
  })
})

describe('student documents: the student', () => {
  it('shows their documents on My school with download and upload, and no edit or remove', async () => {
    signInAs(buildUser({ first_name: 'Alba', last_name: 'Gashi', email: 'alba@student.test', memberships: STUDENT_MEMBERSHIPS }))
    server.use(
      http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ data: MY_SCHOOL })),
      http.get('*/api/organizations/org-1/me/documents', () => HttpResponse.json({ data: [{ ...PASSPORT, can_edit: false }] })),
    )
    renderRoute('/dashboard/my-school')

    const section = within(await screen.findByRole('region', { name: 'Documents' }))
    expect(await section.findByRole('button', { name: 'Download passport.pdf' })).toBeInTheDocument()
    expect(section.getByRole('button', { name: 'Upload document' })).toBeInTheDocument()
    expect(section.queryByRole('button', { name: 'Edit passport.pdf' })).not.toBeInTheDocument()
    expect(section.queryByRole('button', { name: 'Remove passport.pdf' })).not.toBeInTheDocument()
  })
})
