// The schemas live in the shared package so the frontend forms validate the same way
export {
  changePasswordSchema,
  forgotPasswordSchema,
  logoutSchema,
  refreshTokenSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  updateProfileSchema,
  userLoginSchema,
  userRegisterSchema,
  verifyEmailSchema,
} from '@shigjetademy/shared/auth'
