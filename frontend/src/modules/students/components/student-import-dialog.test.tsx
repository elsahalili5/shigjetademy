import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ImportStudentsInput, ImportStudentsResult } from '@shigjetademy/shared/student-import'
import type { StudentPage } from '@shigjetademy/shared/students'
import { buildUser, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const EMPTY_PAGE: StudentPage = { students: [], total: 0, counts: { ACTIVE: 0, ARCHIVED: 0 } }

const CSV = ['Emri;Mbiemri;Datëlindja;Email i prindit;Grupi;Ngjyra', 'Arta;Gashi;14.03.2012;drita@family.test;English B2 · Group A;blue', ';Nobody;;;;'].join('\n')

const DRY_RUN: ImportStudentsResult = {
  rows: [
    { row: 1, status: 'READY', student_name: 'Arta Gashi', student_number: 'STU-0004', errors: [], parent: 'EXISTING', groups: ['English B2 · Group A'] },
    { row: 2, status: 'ERROR', student_name: 'Nobody', student_number: null, errors: [{ field: 'first_name', message: 'Enter the first name.' }], parent: null, groups: [] },
  ],
  ready_count: 1,
  error_count: 1,
  imported_count: 0,
}

const IMPORTED: ImportStudentsResult = { ...DRY_RUN, rows: [{ ...DRY_RUN.rows[0], status: 'IMPORTED' }, DRY_RUN.rows[1]], ready_count: 0, imported_count: 1 }

describe('importing students from a spreadsheet', () => {
  it('reads the file, matches Albanian headings, shows what the server found, and imports the rows that pass', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    const sent: ImportStudentsInput[] = []
    server.use(
      http.get('*/api/organizations/org-1/students', () => HttpResponse.json({ data: EMPTY_PAGE })),
      http.post('*/api/organizations/org-1/students/import', async ({ request }) => {
        const body = (await request.json()) as ImportStudentsInput
        sent.push(body)
        return HttpResponse.json({ data: body.dry_run ? DRY_RUN : IMPORTED }, { status: body.dry_run ? 200 : 201 })
      }),
    )
    const { user } = renderRoute('/dashboard/students')

    await user.click(await screen.findByRole('button', { name: 'Import' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Import students' }))
    await user.upload(dialog.getByLabelText(/Choose a CSV file/), new File([CSV], 'nxenesit.csv', { type: 'text/csv' }))

    expect(await dialog.findByText(/has 2 students/)).toBeInTheDocument()
    expect(dialog.getByRole('combobox', { name: 'What Emri holds' })).toHaveValue('first_name')
    expect(dialog.getByRole('combobox', { name: 'What Grupi holds' })).toHaveValue('groups')
    expect(dialog.getByRole('combobox', { name: 'What Ngjyra holds' })).toHaveValue('')
    await user.click(dialog.getByRole('button', { name: 'Check rows' }))

    expect(await dialog.findByText('1 student ready')).toBeInTheDocument()
    expect(sent[0]).toMatchObject({ dry_run: true, rows: [{ first_name: 'Arta', last_name: 'Gashi', date_of_birth: '14.03.2012', parent_email: 'drita@family.test', groups: 'English B2 · Group A' }, { first_name: '', last_name: 'Nobody' }] })
    expect(within(dialog.getByRole('region', { name: 'Rows that need fixing' })).getByText('First name: Enter the first name.')).toBeInTheDocument()
    expect(within(dialog.getByRole('region', { name: 'Students ready to import' })).getByRole('rowheader', { name: 'Arta Gashi' }).closest('tr')).toHaveTextContent('STU-0004Existing parentEnglish B2 · Group A')
    await user.click(dialog.getByRole('button', { name: 'Import 1 student' }))

    expect(await dialog.findByText('Imported 1 student.')).toBeInTheDocument()
    expect(dialog.getByText(/1 row was left out/)).toBeInTheDocument()
    await waitFor(() => expect(sent[1]?.dry_run).toBe(false))
  })

  it('needs columns for first and last names before checking', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/students', () => HttpResponse.json({ data: EMPTY_PAGE })))
    const { user } = renderRoute('/dashboard/students')

    await user.click(await screen.findByRole('button', { name: 'Import' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Import students' }))
    await user.upload(dialog.getByLabelText(/Choose a CSV file/), new File(['Full name,Class\nArta Gashi,5A'], 'list.csv', { type: 'text/csv' }))

    expect(await dialog.findByText('Choose which column holds the first name and the last name.')).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Check rows' })).toBeDisabled()
  })

  it('says when the file has no students in it', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/students', () => HttpResponse.json({ data: EMPTY_PAGE })))
    const { user } = renderRoute('/dashboard/students')

    await user.click(await screen.findByRole('button', { name: 'Import' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Import students' }))
    await user.upload(dialog.getByLabelText(/Choose a CSV file/), new File(['First name,Last name\n'], 'empty.csv', { type: 'text/csv' }))

    expect(await dialog.findByText('This file has headings but no students under them.')).toBeInTheDocument()
  })
})
