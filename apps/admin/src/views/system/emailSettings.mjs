export function activationMailRequired(settings) {
  return Number(settings.emailRegisterStatus) === 1 && Number(settings.isVerifyEmail) === 1
}

export function normalizeEmailSettings(settings) {
  return {
    ...settings,
    emailLoginStatus: String(settings.emailLoginStatus ?? '0'),
    emailRegisterStatus: String(settings.emailRegisterStatus ?? '0'),
    isVerifyEmail: String(settings.isVerifyEmail ?? '1'),
  }
}
