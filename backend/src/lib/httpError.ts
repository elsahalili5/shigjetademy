import type { Response } from 'express'

/** Messages per field, in the shape the validation middleware answers with, so forms show them under their inputs */
export type FieldErrors = Record<string, string[]>

/** An error a service throws on purpose, carrying the HTTP status the controller should answer with */
export class HttpError extends Error {
  readonly status: number
  readonly fieldErrors?: FieldErrors
  /** A stable name for the refusal, so a client can react to it without reading the message */
  readonly code?: string

  constructor(status: number, message: string, options: { fieldErrors?: FieldErrors; code?: string } = {}) {
    super(message)
    this.status = status
    this.fieldErrors = options.fieldErrors
    this.code = options.code
  }
}

type RefuseFieldParams = {
  field: string
  status: number
  message: string
}

/** An HttpError that also shows its message under one form field */
export const refuseField = ({ field, status, message }: RefuseFieldParams) => new HttpError(status, message, { fieldErrors: { [field]: [message] } })

type SendErrorParams = {
  res: Response
  error: unknown
  fallback: string
}

/** Answers with the HttpError's status, or logs the unknown error and answers 500 with the fallback message */
export const sendError = ({ res, error, fallback }: SendErrorParams) => {
  if (error instanceof HttpError) {
    const details = error.fieldErrors ? { details: { formErrors: [], fieldErrors: error.fieldErrors } } : {}
    const code = error.code ? { code: error.code } : {}
    return res.status(error.status).json({ error: error.message, ...code, ...details })
  }
  console.error(error)
  return res.status(500).json({ error: fallback })
}
