import { apiClient } from '#/api/client'
import type {
  AuthTokens,
  AuthUser,
  ChangePasswordInput,
  DemoLoginInput,
  ForgotPasswordInput,
  LoginUserInput,
  LoginUserResponse,
  LogoutInput,
  RegisterUserInput,
  RegisterUserResponse,
  ResendVerificationInput,
  ResetPasswordInput,
  UpdateLocaleInput,
  UpdateProfileInput,
  VerifyEmailInput,
} from '@shigjetademy/shared/auth'

export const authApi = {
  login: (payload: LoginUserInput) => apiClient.post<LoginUserResponse, LoginUserInput>('/auth/login', payload),
  demoLogin: (payload: DemoLoginInput) => apiClient.post<LoginUserResponse, DemoLoginInput>('/auth/demo', payload),
  register: (payload: RegisterUserInput) => apiClient.post<RegisterUserResponse, RegisterUserInput>('/auth/register', payload),
  verifyEmail: (payload: VerifyEmailInput) => apiClient.post<LoginUserResponse, VerifyEmailInput>('/auth/verify-email', payload),
  resendVerification: (payload: ResendVerificationInput) => apiClient.post<unknown, ResendVerificationInput>('/auth/resend-verification', payload),
  forgotPassword: (payload: ForgotPasswordInput) => apiClient.post<unknown, ForgotPasswordInput>('/auth/forgot-password', payload),
  resetPassword: (payload: ResetPasswordInput) => apiClient.post<LoginUserResponse, ResetPasswordInput>('/auth/reset-password', payload),
  me: () => apiClient.get<AuthUser>('/auth/me'),
  updateProfile: (payload: UpdateProfileInput) => apiClient.put<AuthUser, UpdateProfileInput>('/auth/me', payload),
  updateLocale: (payload: UpdateLocaleInput) => apiClient.put<AuthUser, UpdateLocaleInput>('/auth/me/locale', payload),
  changePassword: (payload: ChangePasswordInput) => apiClient.post<AuthTokens, ChangePasswordInput>('/auth/change-password', payload),
  logout: (refreshToken: string) => apiClient.post<unknown, LogoutInput>('/auth/logout', { refreshToken }),
  uploadAvatar: (file: File) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return apiClient.post<AuthUser, FormData>('/auth/avatar', formData)
  },
  removeAvatar: () => apiClient.delete<AuthUser>('/auth/avatar'),
}
