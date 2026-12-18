export type EmailMode = 'login' | 'register'

export interface EmailModeConfig {
  visible: boolean
  allowLogin: boolean
  allowRegister: boolean
  initialMode: EmailMode
}

export function resolveAuthMode(loginStatus: unknown, registerStatus: unknown): EmailModeConfig {
  const allowLogin = Number(loginStatus) === 1
  const allowRegister = Number(registerStatus) === 1

  return {
    visible: allowLogin || allowRegister,
    allowLogin,
    allowRegister,
    initialMode: allowRegister && !allowLogin ? 'register' : 'login',
  }
}

export const resolveEmailMode = resolveAuthMode
