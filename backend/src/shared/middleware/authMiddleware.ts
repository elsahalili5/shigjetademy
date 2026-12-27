import type { NextFunction, Response } from 'express'
import { prisma } from '@lib/prisma.ts'
import { safeUserSelect } from '@lib/constants.ts'
import { DEMO_READ_ONLY_MESSAGE, isAllowedForDemo } from '@lib/demo.ts'
import { verifyAccessToken } from '@lib/jwt.ts'
import { getMaintenanceRefusal } from '@lib/maintenance.ts'
import type { AuthRequest } from '@lib/types.ts'
import { DEMO_READ_ONLY_CODE } from '@shigjetademy/shared/auth'

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? []
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' })
  }

  let userId: string
  try {
    userId = verifyAccessToken(token)
  } catch {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' })
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: safeUserSelect })
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: User not found' })
  }

  switch (user.status) {
    case 'ACTIVE': {
      req.user = user
      if (user.is_demo && !isAllowedForDemo(req)) {
        return res.status(403).json({ error: DEMO_READ_ONLY_MESSAGE, code: DEMO_READ_ONLY_CODE })
      }
      const maintenanceMessage = await getMaintenanceRefusal(user)
      if (maintenanceMessage) {
        return res.status(503).json({ error: maintenanceMessage })
      }
      return next()
    }
    case 'LOCKED':
      return res.status(403).json({ error: 'Forbidden: Account is locked' })
    case 'DISABLED':
      return res.status(403).json({ error: 'Forbidden: Account is disabled' })
    case 'PENDING':
      return res.status(403).json({ error: 'Forbidden: Account not activated' })
    default: {
      const unhandled: never = user.status
      throw new Error(`Unhandled user status: ${String(unhandled)}`)
    }
  }
}
