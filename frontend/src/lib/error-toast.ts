import { toast } from 'react-hot-toast'
import { DEMO_READ_ONLY_CODE } from '@shigjetademy/shared/auth'
import { getErrorCode, getErrorMessage } from './error-message'

export function showErrorToast(error: unknown) {
  // The demo's own dialog explains a refused change, so a toast would only repeat it
  if (getErrorCode(error) === DEMO_READ_ONLY_CODE) return
  toast.error(getErrorMessage(error))
}
