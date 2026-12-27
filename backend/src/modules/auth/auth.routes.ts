import { Router } from 'express'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { AuthController } from './auth.controller.ts'
import { changePasswordSchema, demoLoginSchema, forgotPasswordSchema, logoutSchema, refreshTokenSchema, resendVerificationSchema, resetPasswordSchema, updateLocaleSchema, updateProfileSchema, userLoginSchema, userRegisterSchema, verifyEmailSchema } from './auth.schema.ts'

const router = Router()

router.post('/register', validateRequestMiddleware(userRegisterSchema), AuthController.registerUser)

router.post('/verify-email', validateRequestMiddleware(verifyEmailSchema), AuthController.verifyEmail)

router.post('/resend-verification', validateRequestMiddleware(resendVerificationSchema), AuthController.resendVerification)

router.post('/forgot-password', validateRequestMiddleware(forgotPasswordSchema), AuthController.forgotPassword)

router.post('/reset-password', validateRequestMiddleware(resetPasswordSchema), AuthController.resetPassword)

router.post('/login', validateRequestMiddleware(userLoginSchema), AuthController.loginUser)

router.post('/demo', validateRequestMiddleware(demoLoginSchema), AuthController.demoLogin)

router.post('/refresh-token', validateRequestMiddleware(refreshTokenSchema), AuthController.refreshToken)

router.post('/logout', validateRequestMiddleware(logoutSchema), AuthController.logoutUser)

router.get('/me', authMiddleware, AuthController.me)

router.put('/me', authMiddleware, validateRequestMiddleware(updateProfileSchema), AuthController.updateProfile)

router.put('/me/locale', authMiddleware, validateRequestMiddleware(updateLocaleSchema), AuthController.updateLocale)

router.post('/change-password', authMiddleware, validateRequestMiddleware(changePasswordSchema), AuthController.changePassword)

router.post('/avatar', authMiddleware, AuthController.uploadAvatar)

router.delete('/avatar', authMiddleware, AuthController.removeAvatar)

export default router
