import type { NextFunction, Response } from 'express'
import type { MemberRole } from '@shigjetademy/shared/auth'
import type { AuthRequest, SafeUser } from '@lib/types.ts'
import { getStudentAccessRefusal } from '@modules/payments/student-access.service.ts'

type ActiveMembership = SafeUser['memberships'][number]

type OrganizationAccessParams = {
  isAllowed: (membership: ActiveMembership) => boolean
  /** Lets the request through while the owner has deactivated the organization, so they can still reactivate it */
  isDeactivatedAllowed?: boolean
  /** Lets a student through while their access is suspended for an overdue payment, for the routes they pay through */
  isAllowedWhileAccessSuspended?: boolean
}

/**
 * Lets the request through when the user is an active member of the organization in `:organizationId`
 * and `isAllowed` accepts their membership. A suspended or deactivated organization is refused for everyone in it,
 * unless the route allows a deactivated one. A student whose access is suspended for an overdue payment is refused with 402,
 * unless the route is one they pay through; nobody else in the organization is affected.
 */
export const requireOrganizationAccess =
  ({ isAllowed, isDeactivatedAllowed = false, isAllowedWhileAccessSuspended = false }: OrganizationAccessParams) =>
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: no user found' })
    }

    const membership = req.user.memberships.find((item) => item.organization.id === req.params.organizationId)
    if (!membership || !isAllowed(membership)) {
      return res.status(403).json({ error: "Forbidden: You don't have permission" })
    }
    switch (membership.organization.status) {
      case 'ACTIVE':
        break
      case 'SUSPENDED':
        // A public school is never suspended (the service refuses it); this keeps one open even if a row says otherwise
        if (membership.organization.sector === 'PUBLIC') break
        return res.status(403).json({ error: 'This organization is suspended' })
      case 'DEACTIVATED':
        if (isDeactivatedAllowed) break
        return res.status(403).json({ error: 'This organization is deactivated' })
      default: {
        const unhandled: never = membership.organization.status
        throw new Error(`Unhandled organization status: ${String(unhandled)}`)
      }
    }

    // A public organization never restricts anyone over unpaid invoices, so its students are not even checked
    if (membership.role === 'STUDENT' && membership.organization.sector !== 'PUBLIC' && !isAllowedWhileAccessSuspended) {
      const refusal = await getStudentAccessRefusal({ organizationId: membership.organization.id, userId: req.user.id })
      if (refusal) return res.status(402).json(refusal)
    }

    next()
  }

const hasRole = (roles: MemberRole[]) => (membership: ActiveMembership) => roles.includes(membership.role)

/** Lets the request through when the user is an active member of the organization in `:organizationId` with one of the given roles */
export const requireMembership = (roles: MemberRole[]) => requireOrganizationAccess({ isAllowed: hasRole(roles) })

/** Like requireMembership, but also lets the request through while the organization is deactivated; a suspension still refuses it */
export const requireMembershipWhileDeactivated = (roles: MemberRole[]) => requireOrganizationAccess({ isAllowed: hasRole(roles), isDeactivatedAllowed: true })

/** Like requireMembership, but also lets a student through while their access is suspended for an overdue payment: for the routes they see and pay what they owe through */
export const requireMembershipWhileAccessSuspended = (roles: MemberRole[]) => requireOrganizationAccess({ isAllowed: hasRole(roles), isAllowedWhileAccessSuspended: true })
