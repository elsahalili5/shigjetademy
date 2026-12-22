import { useId, useState } from 'react'
import type { ChangeEvent, RefObject } from 'react'
import { CircleAlert, CircleCheck, Download, FileSpreadsheet } from 'lucide-react'
import { guessColumnFields, IMPORT_FIELD_LABELS, IMPORT_FIELDS, IMPORT_MAX_ROWS, IMPORT_TEMPLATE_CSV, parseCsv } from '@shigjetademy/shared/student-import'
import type { ImportField, ImportRowResult, ImportStudentRow, ImportStudentsResult } from '@shigjetademy/shared/student-import'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { getErrorMessage } from '#/lib/error-message'
import { saveFile } from '#/lib/save-file'
import { useImportStudents } from '../hooks/use-import-students'
import { getMissingFields, toImportRows } from '../utils/import-rows'

const TEMPLATE_FILE_NAME = 'shigjetademy-students-template.csv'

type ParsedFile = {
  fileName: string
  headings: string[]
  body: string[][]
}

type ImportStep =
  | { step: 'choose'; error: string | null }
  | { step: 'map'; file: ParsedFile; columnFields: Array<ImportField | null> }
  | { step: 'review'; file: ParsedFile; columnFields: Array<ImportField | null>; rows: ImportStudentRow[]; result: ImportStudentsResult }
  | { step: 'done'; result: ImportStudentsResult }

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** The file's heading row and student rows, or why it can't be used */
const readFile = async (file: File): Promise<ParsedFile | string> => {
  const [headings, ...body] = parseCsv(await file.text())
  if (!headings) return 'This file is empty. Save your spreadsheet as CSV and try again.'
  if (body.length === 0) return 'This file has headings but no students under them.'
  if (body.length > IMPORT_MAX_ROWS) return `This file has ${body.length} students. Import at most ${IMPORT_MAX_ROWS} at a time.`
  return { fileName: file.name, headings, body }
}

interface StudentImportDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  onImported: (result: ImportStudentsResult) => void
}

/** Imports students from a spreadsheet saved as CSV: choose the file, check which column holds what, review every row as the server checks it, then import those that pass */
export function StudentImportDialog({ dialogRef, organizationId, onImported }: StudentImportDialogProps) {
  const importStudents = useImportStudents(organizationId)
  const [state, setState] = useState<ImportStep>({ step: 'choose', error: null })

  const handleClose = () => {
    dialogRef.current?.close()
    setState({ step: 'choose', error: null })
    importStudents.reset()
  }

  const handleFile = async (file: File) => {
    const parsed = await readFile(file)
    if (typeof parsed === 'string') {
      setState({ step: 'choose', error: parsed })
      return
    }
    setState({ step: 'map', file: parsed, columnFields: guessColumnFields(parsed.headings) })
  }

  const handleCheck = (file: ParsedFile, columnFields: Array<ImportField | null>) => {
    const rows = toImportRows({ body: file.body, columnFields })
    importStudents.mutate({ rows, isDryRun: true }, { onSuccess: (result) => setState({ step: 'review', file, columnFields, rows, result }) })
  }

  const handleImport = (rows: ImportStudentRow[]) => {
    importStudents.mutate(
      { rows, isDryRun: false },
      {
        onSuccess: (result) => {
          setState({ step: 'done', result })
          onImported(result)
        },
      },
    )
  }

  return (
    <FormDialog dialogRef={dialogRef} size="wide" title="Import students" subtitle="From a spreadsheet saved as CSV, with their parents and groups" onClose={handleClose}>
      <ImportStepView
        state={state}
        isPending={importStudents.isPending}
        error={importStudents.error}
        onFile={(file) => void handleFile(file)}
        onMap={(columnFields) => setState((current) => (current.step === 'map' ? { ...current, columnFields } : current))}
        onCheck={handleCheck}
        onBack={(file, columnFields) => {
          importStudents.reset()
          setState({ step: 'map', file, columnFields })
        }}
        onImport={handleImport}
        onClose={handleClose}
      />
    </FormDialog>
  )
}

interface ImportStepViewProps {
  state: ImportStep
  isPending: boolean
  error: unknown
  onFile: (file: File) => void
  onMap: (columnFields: Array<ImportField | null>) => void
  onCheck: (file: ParsedFile, columnFields: Array<ImportField | null>) => void
  onBack: (file: ParsedFile, columnFields: Array<ImportField | null>) => void
  onImport: (rows: ImportStudentRow[]) => void
  onClose: () => void
}

function ImportStepView({ state, isPending, error, onFile, onMap, onCheck, onBack, onImport, onClose }: ImportStepViewProps) {
  switch (state.step) {
    case 'choose':
      return <ChooseFile error={state.error} onFile={onFile} onCancel={onClose} />
    case 'map':
      return <MapColumns file={state.file} columnFields={state.columnFields} isPending={isPending} error={error} onChange={onMap} onCheck={() => onCheck(state.file, state.columnFields)} onCancel={onClose} />
    case 'review':
      return <ReviewRows result={state.result} isPending={isPending} error={error} onBack={() => onBack(state.file, state.columnFields)} onImport={() => onImport(state.rows)} />
    case 'done':
      return <ImportDone result={state.result} onClose={onClose} />
    default: {
      const unknown: never = state
      throw new Error(`Unknown import step: ${String(unknown)}`)
    }
  }
}

interface ChooseFileProps {
  error: string | null
  onFile: (file: File) => void
  onCancel: () => void
}

function ChooseFile({ error, onFile, onCancel }: ChooseFileProps) {
  const inputId = useId()

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onFile(file)
  }

  const handleTemplate = () => saveFile({ blob: new Blob([IMPORT_TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' }), fileName: TEMPLATE_FILE_NAME })

  return (
    <>
      <div className="grid gap-5 overflow-y-auto px-6 py-5">
        {error ? <FormAlert>{error}</FormAlert> : null}
        <label
          htmlFor={inputId}
          className="grid cursor-pointer justify-items-center gap-2 rounded-(--radius) border border-dashed border-rule-strong bg-mist px-6 py-9 text-center transition-colors duration-150 hover:border-green-deep hover:bg-green-wash/40 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-deep"
        >
          <FileSpreadsheet size={30} strokeWidth={1.6} className="text-green-deep" aria-hidden="true" />
          <span className="font-semibold">Choose a CSV file</span>
          <span className="text-[0.93rem] text-ink-2">Up to {IMPORT_MAX_ROWS} students. Your own column headings are fine: you check which is which next.</span>
          <input id={inputId} className="sr-only" type="file" accept=".csv,text/csv" onChange={handleChange} />
        </label>
        <ul className="grid list-disc gap-1.5 pl-5 text-[0.95rem] text-ink-2">
          <li>In Excel or Google Sheets, save or download the sheet as CSV. The first row holds the column headings.</li>
          <li>Dates can be written 14.03.2012 or 2012-03-14. Leave the student number empty to number students automatically.</li>
          <li>One parent per row. A parent with several children is added once, matched by email.</li>
          <li>Groups are written Course · Group, like English B2 · Group A. Separate several with a semicolon.</li>
        </ul>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-rule px-6 py-4">
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={handleTemplate}>
          <Download size={17} strokeWidth={2} aria-hidden="true" />
          Download template
        </button>
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onCancel}>
          Cancel
        </button>
      </footer>
    </>
  )
}

interface MapColumnsProps {
  file: ParsedFile
  columnFields: Array<ImportField | null>
  isPending: boolean
  error: unknown
  onChange: (columnFields: Array<ImportField | null>) => void
  onCheck: () => void
  onCancel: () => void
}

const LEAVE_OUT = ''

function MapColumns({ file, columnFields, isPending, error, onChange, onCheck, onCancel }: MapColumnsProps) {
  const missing = getMissingFields(columnFields)

  // A field belongs to one column: picking it for another leaves the first one out
  const handlePick = (column: number, value: string) => {
    const field = IMPORT_FIELDS.find((candidate) => candidate === value) ?? null
    onChange(columnFields.map((current, index) => (index === column ? field : current === field ? null : current)))
  }

  return (
    <>
      <div className="grid gap-4 overflow-y-auto px-6 py-5">
        <p className="text-ink-2">
          <strong className="font-semibold text-ink">{file.fileName}</strong> has {plural(file.body.length, 'student', 'students')}. Check what each column holds.
        </p>
        {missing.length > 0 ? <FormAlert>{`Choose which column holds the ${missing.map((field) => IMPORT_FIELD_LABELS[field].toLowerCase()).join(' and the ')}.`}</FormAlert> : null}
        {error ? <FormAlert>{getErrorMessage(error)}</FormAlert> : null}
        <table className="w-full text-left text-[0.95rem]">
          <thead className="text-[0.85rem] text-ink-3">
            <tr>
              <th className="pb-2 font-semibold">Column in your file</th>
              <th className="pb-2 font-semibold max-[560px]:hidden">First row</th>
              <th className="pb-2 font-semibold">Holds</th>
            </tr>
          </thead>
          <tbody>
            {file.headings.map((heading, column) => (
              <tr key={`${heading}-${column}`} className="border-t border-rule">
                <th scope="row" className="py-2.5 pr-3 font-semibold break-words">
                  {heading || `Column ${column + 1}`}
                </th>
                <td className="max-w-[24ch] truncate py-2.5 pr-3 text-ink-2 max-[560px]:hidden">{file.body[0]?.[column] || '–'}</td>
                <td className="py-2">
                  <select
                    className="min-h-10 w-full rounded-[10px] border border-rule-strong bg-white px-3"
                    aria-label={`What ${heading || `column ${column + 1}`} holds`}
                    value={columnFields[column] ?? LEAVE_OUT}
                    onChange={(event) => handlePick(column, event.target.value)}
                  >
                    <option value={LEAVE_OUT}>Leave out</option>
                    {IMPORT_FIELDS.map((field) => (
                      <option key={field} value={field}>
                        {IMPORT_FIELD_LABELS[field]}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-rule px-6 py-4">
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button--primary min-h-11 px-5 text-base" onClick={onCheck} disabled={isPending || missing.length > 0}>
          {isPending ? 'Checking…' : 'Check rows'}
        </button>
      </footer>
    </>
  )
}

interface ReviewRowsProps {
  result: ImportStudentsResult
  isPending: boolean
  error: unknown
  onBack: () => void
  onImport: () => void
}

function ReviewRows({ result, isPending, error, onBack, onImport }: ReviewRowsProps) {
  const problems = result.rows.filter((row) => row.status === 'ERROR')
  const ready = result.rows.filter((row) => row.status === 'READY')
  return (
    <>
      <div className="grid gap-5 overflow-y-auto px-6 py-5">
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-green-deep">
            <CircleCheck size={18} strokeWidth={2} aria-hidden="true" />
            {plural(result.ready_count, 'student', 'students')} ready
          </span>
          {result.error_count > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-coral-deep">
              <CircleAlert size={18} strokeWidth={2} aria-hidden="true" />
              {plural(result.error_count, 'row needs', 'rows need')} fixing
            </span>
          ) : null}
        </p>
        {error ? <FormAlert>{getErrorMessage(error)}</FormAlert> : null}
        {problems.length > 0 ? (
          <section aria-label="Rows that need fixing" className="grid gap-2">
            <p className="text-[0.95rem] text-ink-2">These rows are left out. Fix them in your file and import them again later; the rest import now.</p>
            <ul className="rounded-(--radius) border border-coral-wash">
              {problems.map((row) => (
                <ProblemRow key={row.row} row={row} />
              ))}
            </ul>
          </section>
        ) : null}
        {ready.length > 0 ? (
          <section aria-label="Students ready to import" className="overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="text-[0.85rem] text-ink-3">
                <tr>
                  <th className="pb-2 font-semibold">Row</th>
                  <th className="pb-2 font-semibold">Student</th>
                  <th className="pb-2 font-semibold">Number</th>
                  <th className="pb-2 font-semibold">Parent</th>
                  <th className="pb-2 font-semibold">Groups</th>
                </tr>
              </thead>
              <tbody>
                {ready.map((row) => (
                  <tr key={row.row} className="border-t border-rule">
                    <td className="py-2.5 pr-3 tabular text-ink-3">{row.row}</td>
                    <th scope="row" className="py-2.5 pr-3 font-semibold">
                      {row.student_name}
                    </th>
                    <td className="py-2.5 pr-3 tabular">{row.student_number}</td>
                    <td className="py-2.5 pr-3 text-ink-2">{PARENT_LABELS[row.parent ?? 'NONE']}</td>
                    <td className="py-2.5 text-ink-2">{row.groups.join(', ') || '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </div>
      <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-rule px-6 py-4">
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onBack} disabled={isPending}>
          Back
        </button>
        <button type="button" className="button button--primary min-h-11 px-5 text-base" onClick={onImport} disabled={isPending || result.ready_count === 0}>
          {isPending ? 'Importing…' : `Import ${plural(result.ready_count, 'student', 'students')}`}
        </button>
      </footer>
    </>
  )
}

const PARENT_LABELS = { NEW: 'New parent', EXISTING: 'Existing parent', NONE: '–' } as const satisfies Record<NonNullable<ImportRowResult['parent']> | 'NONE', string>

interface ProblemRowProps {
  row: ImportRowResult
}

function ProblemRow({ row }: ProblemRowProps) {
  return (
    <li className="grid gap-1 border-b border-coral-wash px-4 py-3 last:border-b-0">
      <span className="font-semibold">
        Row {row.row} · {row.student_name}
      </span>
      <ul className="grid gap-0.5 text-[0.93rem] text-coral-deep">
        {row.errors.map((error) => (
          <li key={`${error.field}-${error.message}`}>
            {IMPORT_FIELD_LABELS[error.field]}: {error.message}
          </li>
        ))}
      </ul>
    </li>
  )
}

interface ImportDoneProps {
  result: ImportStudentsResult
  onClose: () => void
}

function ImportDone({ result, onClose }: ImportDoneProps) {
  return (
    <>
      <div className="grid justify-items-center gap-3 px-6 py-10 text-center" role="status">
        <CircleCheck size={34} strokeWidth={1.7} className="text-green-deep" aria-hidden="true" />
        <p className="text-[1.2rem] font-semibold">Imported {plural(result.imported_count, 'student', 'students')}.</p>
        {result.error_count > 0 ? <p className="max-w-[48ch] text-ink-2">{plural(result.error_count, 'row was', 'rows were')} left out. Fix them in your file and import just those rows again.</p> : null}
      </div>
      <footer className="flex justify-end border-t border-rule px-6 py-4">
        <button type="button" className="button button--primary min-h-11 px-5 text-base" onClick={onClose}>
          Done
        </button>
      </footer>
    </>
  )
}
