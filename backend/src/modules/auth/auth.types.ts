import type { SessionUser } from '@lib/session-user.ts'
import type { AuthTokens } from '@shigjetademy/shared/auth'

export type {
  AuthTokens,
  ChangePasswordInput,
  DemoLoginInput,
  ForgotPasswordInput,
  LoginUserInput,
  LogoutInput,
  RefreshTokenInput,
  RefreshTokenResponse,
  RegisterUserInput,
  ResendVerificationInput,
  ResetPasswordInput,
  UpdateLocaleInput,
  UpdateProfileInput,
  VerifyEmailInput,
} from '@shigjetademy/shared/auth'

export type LoginUserResponse = AuthTokens & {
  user: SessionUser
}

export type RegisterUserResponse = ({ status: 'SIGNED_IN' } & LoginUserResponse) | { status: 'VERIFY_EMAIL'; email: string }
