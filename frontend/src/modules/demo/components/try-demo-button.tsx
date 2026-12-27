import { MonitorPlay } from 'lucide-react'
import { Link, useNavigate } from '@tanstack/react-router'
import type { DemoRole } from '@shigjetademy/shared/auth'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { useOpenDemo } from '../hooks/use-open-demo'

interface TryDemoButtonProps {
  role: DemoRole
  label: string
  className?: string
}

/**
 * Opens the live demo straight in one role. Someone signed in to a real account goes to the demo page instead,
 * which says that opening the demo signs them out first.
 */
export function TryDemoButton({ role, label, className = '' }: TryDemoButtonProps) {
  const auth = useAuth()
  const navigate = useNavigate()
  const openDemo = useOpenDemo()
  const content = (
    <>
      <MonitorPlay size={17} strokeWidth={2} aria-hidden="true" />
      {label}
    </>
  )

  if (auth.status === 'authenticated' && !auth.user.is_demo) {
    return (
      <Link className={className} to="/live-demo">
        {content}
      </Link>
    )
  }

  const handleClick = () => {
    openDemo.mutate(role, { onSuccess: () => void navigate({ to: '/dashboard' }) })
  }

  return (
    <button type="button" className={className} disabled={openDemo.isPending} onClick={handleClick}>
      {content}
    </button>
  )
}
