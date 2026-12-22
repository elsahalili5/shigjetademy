import { importStudentRowSchema } from '@shigjetademy/shared/student-import'
import type { ImportField, ImportStudentRow } from '@shigjetademy/shared/student-import'

/** Every field empty: the schema fills each one in with '' */
const EMPTY_ROW: ImportStudentRow = importStudentRowSchema.parse({})

type ToImportRowsParams = {
  /** The file's rows under its heading row */
  body: string[][]
  /** The field each column holds, or null to leave it out */
  columnFields: Array<ImportField | null>
}

/** Each spreadsheet row as the fields the server reads, '' for any field no column holds */
export const toImportRows = ({ body, columnFields }: ToImportRowsParams): ImportStudentRow[] =>
  body.map((cells) => {
    const row: ImportStudentRow = { ...EMPTY_ROW }
    columnFields.forEach((field, column) => {
      if (field) row[field] = cells[column] ?? ''
    })
    return row
  })

/** The required fields no column is matched to yet */
export const getMissingFields = (columnFields: Array<ImportField | null>): ImportField[] => (['first_name', 'last_name'] as const).filter((field) => !columnFields.includes(field))
