import { resolveAuthMode } from './emailMode'

export type LoginMethodName = 'email' | 'phoneVerify'

interface LoginConfig {
  emailLoginStatus?: unknown
  emailRegisterStatus?: unknown
  phoneLoginStatus?: unknown
  phoneRegisterStatus?: unknown
}

export function resolveLoginMethods(config: LoginConfig, isInternational = false) {
  const email = resolveAuthMode(config.emailLoginStatus, config.emailRegisterStatus)
  const phone = resolveAuthMode(config.phoneLoginStatus, config.phoneRegisterStatus)
  const label = (name: string, allowLogin: boolean) => isInternational
    ? `${name} ${allowLogin ? 'Login' : 'Registration'}`
    : `${name}${allowLogin ? '登录' : '注册'}`
  const methods = [
    { name: 'email' as const, label: label(isInternational ? 'Email' : '邮箱', email.allowLogin), ...email },
    { name: 'phoneVerify' as const, label: label(isInternational ? 'Phone' : '手机号', phone.allowLogin), ...phone },
  ]
  if (!isInternational) methods.reverse()

  return methods.filter(method => method.visible)
}
