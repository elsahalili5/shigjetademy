import type { z } from 'zod'
import type { gradeGroupParamSchema, gradeStudentParamSchema, certificateParamSchema } from './grades.schema.ts'

export type { GradeGroupQuery, GradeReportQuery } from '@shigjetademy/shared/grades'

export type GradeGroupParam = z.infer<typeof gradeGroupParamSchema>

export type GradeStudentParam = z.infer<typeof gradeStudentParamSchema>

export type CertificateParam = z.infer<typeof certificateParamSchema>
