import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useMatchRoute } from '@tanstack/react-router'
import { ACCESS_SUSPENDED_EVENT } from '#/api/access-suspended'
import { useStudentAccess } from '../hooks/use-student-access'
import { paymentQueryKeys } from '../utils/query-keys'
import { StudentAccessSuspended } from './student-access-suspended'

interface StudentAccessGateProps {
  organizationId: string
  organizationName: string
  children: ReactNode
}

/** A student's pages, or the suspension notice in their place while access is suspended; Payments stays open so they can pay */
export function StudentAccessGate({ organizationId, organizationName, children }: StudentAccessGateProps) {
  const access = useStudentAccess({ organizationId })
  const queryClient = useQueryClient()
  const matchRoute = useMatchRoute()

  // A request refused mid-session means the suspension started after the status was last read
  useEffect(() => {
    const handleSuspended = () => void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.access({ organizationId, studentId: null }) })
    window.addEventListener(ACCESS_SUSPENDED_EVENT, handleSuspended)
    return () => window.removeEventListener(ACCESS_SUSPENDED_EVENT, handleSuspended)
  }, [queryClient, organizationId])

  const isOnPayments = !!matchRoute({ to: '/dashboard/my-payments' })
  if (access.data?.status === 'SUSPENDED' && !isOnPayments) return <StudentAccessSuspended access={access.data} organizationName={organizationName} />
  return children
}
