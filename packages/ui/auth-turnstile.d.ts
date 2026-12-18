export type AuthVerificationAction = 'login' | 'register' | 'sms_code' | 'sso_embed'
export function isTurnstileChallenge(error: unknown): boolean
export function submitWithTurnstile<TBody extends object, TResponse>(
  action: AuthVerificationAction,
  apiBase: string,
  data: TBody,
  submit: (payload: Omit<TBody, 'turnstileToken'> & { turnstileToken?: string }) => Promise<TResponse>,
): Promise<TResponse>
export function verifyAuthSubmission(action: AuthVerificationAction, apiBase?: string): Promise<string>
