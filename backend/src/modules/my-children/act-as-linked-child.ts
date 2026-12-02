// Lets the learning services (assignments, tests, materials) serve a guardian reading one of their linked children. The child is a student for them, with or
// without a login of their own, so a child too young for an account sees exactly what their group's students see, and no other child's data.
import type { NextFunction, Response } from 'express'
import { z } from 'zod'
import { sendError } from '@lib/httpError.ts'
import type { AuthRequest } from '@lib/types.ts'
import { findLinkedChild } from './find-linked-child.ts'

/** After the guardian role check: 404 unless the user is linked to the child in the path, as for a child that doesn't exist; then the request reads as that child */
export const actAsLinkedChild = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized: no user found' })
    // Both ids were validated as uuids by the route's params schema before this runs
    const { organizationId, studentId } = z.object({ organizationId: z.string(), studentId: z.string() }).parse(req.params)
    const child = await findLinkedChild({ organizationId, userId: req.user.id, studentId })
    req.childStudentId = child.id
    return next()
  } catch (error) {
    return sendError({ res, error, fallback: 'Failed to fetch the child' })
  }
}
