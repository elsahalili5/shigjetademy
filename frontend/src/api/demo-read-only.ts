import type { AxiosError } from 'axios'
import { DEMO_READ_ONLY_CODE } from '@shigjetademy/shared/auth'

/** Fired on the window when the server refuses a change because the login is the demo school's */
export const DEMO_READ_ONLY_EVENT = 'shigjetademy:demo-read-only'

const FORBIDDEN_STATUS = 403

export const isDemoReadOnlyError = (error: AxiosError<{ code?: string }>) => error.response?.status === FORBIDDEN_STATUS && error.response.data?.code === DEMO_READ_ONLY_CODE

/** Announces a demo refusal, then passes the error on unchanged */
export const announceDemoReadOnly = (error: AxiosError<{ code?: string }>) => {
  if (isDemoReadOnlyError(error)) window.dispatchEvent(new Event(DEMO_READ_ONLY_EVENT))
  return Promise.reject(error)
}
