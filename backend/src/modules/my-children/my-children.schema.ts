import { assignmentParamSchema, submissionParamSchema } from '@modules/assignments/assignments.schema.ts'
import { materialParamSchema } from '@modules/materials/materials.schema.ts'
import { studentParamSchema } from '@modules/students/students.schema.ts'

// The learning routes of a child keep the path's studentId beside the ids the learning modules read
export const childAssignmentParamSchema = assignmentParamSchema.extend(studentParamSchema.shape)

export const childSubmissionParamSchema = submissionParamSchema.extend(studentParamSchema.shape)

export const childMaterialParamSchema = materialParamSchema.extend(studentParamSchema.shape)
