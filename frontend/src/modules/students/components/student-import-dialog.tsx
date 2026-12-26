import { useId, useState } from 'react'
import type { ChangeEvent, RefObject } from 'react'
import { CircleAlert, CircleCheck, Download, FileSpreadsheet } from 'lucide-react'
import { guessColumnFields, IMPORT_FIELDS, IMPORT_MAX_ROWS, IMPORT_TEMPLATE_CSV, parseCsv } from '@shigjetademy/shared/student-import'
import type { ImportField, ImportRowResult, ImportStudentRow, ImportStudentsResult } from '@shigjetademy/shared/student-import'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { getErrorMessage } from '#/lib/error-message'
import { saveFile } from '#/lib/save-file'
import { useImportStudents } from '../hooks/use-import-students'
import { getMissingFields, toImportRows } from '../utils/import-rows'
import { useMessages, localized } from '#/lib/i18n'
import { studentImportDialogMessages } from './student-import-dialog.messages'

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

const IMPORT_COPY = localized({
  en: {
    students: (count: number) => `${count} ${count === 1 ? 'student' : 'students'}`,
    empty: 'This file is empty. Save your spreadsheet as CSV and try again.',
    noRows: 'This file has headings but no students under them.',
    tooMany: ({ count, max }: { count: number; max: number }) => `This file has ${count} students. Import at most ${max} at a time.`,
    fileHas: (count: number) => ` has ${count} ${count === 1 ? 'student' : 'students'}. Check what each column holds.`,
    chooseColumn: (fields: string[]) => `Choose which column holds the ${fields.join(' and the ')}.`,
    whatHolds: (column: string) => `What ${column} holds`,
    column: (number: number) => `column ${number}`,
    ready: (count: number) => `${count} ${count === 1 ? 'student' : 'students'} ready`,
    needFixing: (count: number) => `${count} ${count === 1 ? 'row needs' : 'rows need'} fixing`,
    importCount: (count: number) => `Import ${count} ${count === 1 ? 'student' : 'students'}`,
    row: ({ row, name }: { row: number; name: string }) => `Row ${row} · ${name}`,
    imported: (count: number) => `Imported ${count} ${count === 1 ? 'student' : 'students'}.`,
    leftOut: (count: number) => `${count} ${count === 1 ? 'row was' : 'rows were'} left out. Fix them in your file and import just those rows again.`,
    parents: { NEW: 'New parent', EXISTING: 'Existing parent', NONE: '–' },
    fields: { first_name: 'First name', last_name: 'Last name', date_of_birth: 'Date of birth', student_number: 'Student number', enrolled_on: 'Enrolled on', notes: 'Notes', parent_first_name: 'Parent first name', parent_last_name: 'Parent last name', parent_email: 'Parent email', parent_phone: 'Parent phone', parent_relationship: 'Parent relationship', groups: 'Groups' } satisfies Record<ImportField, string>,
  },
  sq: {
    students: (count: number) => `${count} nxënës`,
    empty: 'Ky skedar është bosh. Ruajeni tabelën si CSV dhe provoni përsëri.',
    noRows: 'Ky skedar ka tituj, por asnjë nxënës poshtë tyre.',
    tooMany: ({ count, max }: { count: number; max: number }) => `Ky skedar ka ${count} nxënës. Importoni më së shumti ${max} njëherësh.`,
    fileHas: (count: number) => ` ka ${count} nxënës. Kontrolloni çfarë përmban çdo kolonë.`,
    chooseColumn: (fields: string[]) => `Zgjidhni cila kolonë përmban ${fields.join(' dhe ')}.`,
    whatHolds: (column: string) => `Çfarë përmban ${column}`,
    column: (number: number) => `kolona ${number}`,
    ready: (count: number) => `${count} nxënës gati`,
    needFixing: (count: number) => `${count} ${count === 1 ? 'rresht duhet rregulluar' : 'rreshta duhen rregulluar'}`,
    importCount: (count: number) => `Importo ${count} nxënës`,
    row: ({ row, name }: { row: number; name: string }) => `Rreshti ${row} · ${name}`,
    imported: (count: number) => `U importuan ${count} nxënës.`,
    leftOut: (count: number) => `${count} ${count === 1 ? 'rresht u la jashtë' : 'rreshta u lanë jashtë'}. Rregullojini në skedarin tuaj dhe importoni përsëri vetëm ata rreshta.`,
    parents: { NEW: 'Prind i ri', EXISTING: 'Prind ekzistues', NONE: '–' },
    fields: { first_name: 'Emri', last_name: 'Mbiemri', date_of_birth: 'Data e lindjes', student_number: 'Numri i nxënësit', enrolled_on: 'Regjistruar më', notes: 'Shënime', parent_first_name: 'Emri i prindit', parent_last_name: 'Mbiemri i prindit', parent_email: 'Emaili i prindit', parent_phone: 'Telefoni i prindit', parent_relationship: 'Lidhja e prindit', groups: 'Grupet' },
  },
})

/** The file's heading row and student rows, or why it can't be used */
const readFile = async (file: File): Promise<ParsedFile | string> => {
  const [headings, ...body] = parseCsv(await file.text())
  if (!headings) return IMPORT_COPY.empty
  if (body.length === 0) return IMPORT_COPY.noRows
  if (body.length > IMPORT_MAX_ROWS) return IMPORT_COPY.tooMany({ count: body.length, max: IMPORT_MAX_ROWS })
  return { fileName: file.name, headings, body }
}

interface StudentImportDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  onImported: (result: ImportStudentsResult) => void
}

/** Imports students from a spreadsheet saved as CSV: choose the file, check which column holds what, review every row as the server checks it, then import those that pass */
export function StudentImportDialog({ dialogRef, organizationId, onImported }: StudentImportDialogProps) {
  const m = useMessages(studentImportDialogMessages)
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
    <FormDialog dialogRef={dialogRef} size="wide" title={m.importStudents} subtitle={m.fromASpreadsheetSaved} onClose={handleClose}>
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
  const m = useMessages(studentImportDialogMessages)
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
          <span className="font-semibold">{m.chooseACsvFile}</span>
          <span className="text-[0.93rem] text-ink-2">{m.importLimitHint(IMPORT_MAX_ROWS)}</span>
          <input id={inputId} className="sr-only" type="file" accept=".csv,text/csv" onChange={handleChange} />
        </label>
        <ul className="grid list-disc gap-1.5 pl-5 text-[0.95rem] text-ink-2">
          <li>{m.inExcelOrGoogle}</li>
          <li>{m.datesCanBeWritten}</li>
          <li>{m.oneParentPerRow}</li>
          <li>{m.groupsAreWrittenCourse}</li>
        </ul>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-rule px-6 py-4">
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={handleTemplate}>
          <Download size={17} strokeWidth={2} aria-hidden="true" />
          {m.downloadTemplate}
        </button>
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onCancel}>
          {m.cancel}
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
  const m = useMessages(studentImportDialogMessages)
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
          <strong className="font-semibold text-ink">{file.fileName}</strong>{IMPORT_COPY.fileHas(file.body.length)}
        </p>
        {missing.length > 0 ? <FormAlert>{IMPORT_COPY.chooseColumn(missing.map((field) => IMPORT_COPY.fields[field].toLowerCase()))}</FormAlert> : null}
        {error ? <FormAlert>{getErrorMessage(error)}</FormAlert> : null}
        <table className="w-full text-left text-[0.95rem]">
          <thead className="text-[0.85rem] text-ink-3">
            <tr>
              <th className="pb-2 font-semibold">{m.columnInYourFile}</th>
              <th className="pb-2 font-semibold max-[560px]:hidden">{m.firstRow}</th>
              <th className="pb-2 font-semibold">{m.holds}</th>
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
                    aria-label={IMPORT_COPY.whatHolds(heading || IMPORT_COPY.column(column + 1))}
                    value={columnFields[column] ?? LEAVE_OUT}
                    onChange={(event) => handlePick(column, event.target.value)}
                  >
                    <option value={LEAVE_OUT}>{m.leaveOut}</option>
                    {IMPORT_FIELDS.map((field) => (
                      <option key={field} value={field}>
                        {IMPORT_COPY.fields[field]}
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
          {m.cancel}
        </button>
        <button type="button" className="button button--primary min-h-11 px-5 text-base" onClick={onCheck} disabled={isPending || missing.length > 0}>
          {isPending ? m.checking : m.checkRows}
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
  const m = useMessages(studentImportDialogMessages)
  const problems = result.rows.filter((row) => row.status === 'ERROR')
  const ready = result.rows.filter((row) => row.status === 'READY')
  return (
    <>
      <div className="grid gap-5 overflow-y-auto px-6 py-5">
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-green-deep">
            <CircleCheck size={18} strokeWidth={2} aria-hidden="true" />
            {IMPORT_COPY.ready(result.ready_count)}
          </span>
          {result.error_count > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-coral-deep">
              <CircleAlert size={18} strokeWidth={2} aria-hidden="true" />
              {IMPORT_COPY.needFixing(result.error_count)}
            </span>
          ) : null}
        </p>
        {error ? <FormAlert>{getErrorMessage(error)}</FormAlert> : null}
        {problems.length > 0 ? (
          <section aria-label={m.rowsThatNeedFixing} className="grid gap-2">
            <p className="text-[0.95rem] text-ink-2">{m.theseRowsAreLeft}</p>
            <ul className="rounded-(--radius) border border-coral-wash">
              {problems.map((row) => (
                <ProblemRow key={row.row} row={row} />
              ))}
            </ul>
          </section>
        ) : null}
        {ready.length > 0 ? (
          <section aria-label={m.studentsReadyToImport} className="overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="text-[0.85rem] text-ink-3">
                <tr>
                  <th className="pb-2 font-semibold">{m.row}</th>
                  <th className="pb-2 font-semibold">{m.student}</th>
                  <th className="pb-2 font-semibold">{m.number}</th>
                  <th className="pb-2 font-semibold">{m.parent}</th>
                  <th className="pb-2 font-semibold">{m.groups}</th>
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
                    <td className="py-2.5 pr-3 text-ink-2">{IMPORT_COPY.parents[row.parent ?? 'NONE']}</td>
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
          {m.back}
        </button>
        <button type="button" className="button button--primary min-h-11 px-5 text-base" onClick={onImport} disabled={isPending || result.ready_count === 0}>
          {isPending ? m.importing : IMPORT_COPY.importCount(result.ready_count)}
        </button>
      </footer>
    </>
  )
}


interface ProblemRowProps {
  row: ImportRowResult
}

function ProblemRow({ row }: ProblemRowProps) {
  return (
    <li className="grid gap-1 border-b border-coral-wash px-4 py-3 last:border-b-0">
      <span className="font-semibold">
        {IMPORT_COPY.row({ row: row.row, name: row.student_name })}
      </span>
      <ul className="grid gap-0.5 text-[0.93rem] text-coral-deep">
        {row.errors.map((error) => (
          <li key={`${error.field}-${error.message}`}>
            {IMPORT_COPY.fields[error.field]}: {error.message}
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
  const m = useMessages(studentImportDialogMessages)
  return (
    <>
      <div className="grid justify-items-center gap-3 px-6 py-10 text-center" role="status">
        <CircleCheck size={34} strokeWidth={1.7} className="text-green-deep" aria-hidden="true" />
        <p className="text-[1.2rem] font-semibold">{IMPORT_COPY.imported(result.imported_count)}</p>
        {result.error_count > 0 ? <p className="max-w-[48ch] text-ink-2">{IMPORT_COPY.leftOut(result.error_count)}</p> : null}
      </div>
      <footer className="flex justify-end border-t border-rule px-6 py-4">
        <button type="button" className="button button--primary min-h-11 px-5 text-base" onClick={onClose}>
          {m.done}
        </button>
      </footer>
    </>
  )
}
