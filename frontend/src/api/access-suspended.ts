import type { AxiosError } from 'axios'
import { ACCESS_SUSPENDED_CODE } from '@shigjetademy/shared/payments'

/** Fired on the window when the server refuses a student because their access is suspended for an overdue payment */
export const ACCESS_SUSPENDED_EVENT = 'shigjetademy:access-suspended'

const PAYMENT_REQUIRED_STATUS = 402

/** Announces a suspension refusal, then passes the error on unchanged */
export const announceAccessSuspended = (error: AxiosError<{ code?: string }>) => {
  if (error.response?.status === PAYMENT_REQUIRED_STATUS && error.response.data?.code === ACCESS_SUSPENDED_CODE) window.dispatchEvent(new Event(ACCESS_SUSPENDED_EVENT))
  return Promise.reject(error)
}
