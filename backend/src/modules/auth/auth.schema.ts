// The schemas live in the shared package so the frontend forms validate the same way
export {
  changePasswordSchema,
  logoutSchema,
  refreshTokenSchema,
  resendVerificationSchema,
  updateProfileSchema,
  userLoginSchema,
  userRegisterSchema,
  verifyEmailSchema,
} from '@shigjetademy/shared/auth'
