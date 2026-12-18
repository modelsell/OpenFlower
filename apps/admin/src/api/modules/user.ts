import { submitWithTurnstile } from '@openflower/ui/auth-turnstile'
import '@openflower/ui/auth-turnstile.css'
import api from '../index'

export interface BatchGenerateResult {
  successCount: number
  failCount: number
  generated: Array<{ username: string; email: string; password: string }>
  errors: Array<{ username: string; reason: string }>
}

export default {
  login: (data: {
    username: string
    password: string
  }) => {
    const { username, password } = data
    return submitWithTurnstile(
      'login', import.meta.env.VITE_APP_API_BASEURL || '/api', { username, password },
      payload => api.post('auth/login', payload),
    )
  },

  permission: () => api.get('auth/getInfo'),

  getInfo: () => api.get('auth/getInfo'),

  queryAllUser: (params: Api.ListQuery) => api.get('user/queryAll', { params }),

  updateUserStatus: (data: {
    id: number
    status: number
  }) => api.post('user/updateStatus', data),

  resetUserPassword: (data: { id: number }) => api.post('user/resetUserPass', data),

  sendUserCrami: (data: {
    userId: number
    model3Count: number
    model4Count: number
    drawMjCount: number
    days: number
  }) => api.post('user/recharge', data),

  updatePassword: (data: {
    oldPassword: string
    password: string
  }) => api.post('auth/updatePassword', data),

  batchImportUsers: (data: { users: Array<{ name: string; email: string; password: string; phone?: string; drawMjCount: number }>; packageId?: number }) =>
    api.post('user/batchImport', data),

  batchGenerateUsers: (data: { prefix: string; count: number; password: string; drawMjCount: number; packageId?: number }) =>
    api.post<BatchGenerateResult, BatchGenerateResult | { data: BatchGenerateResult }>('user/batchGenerate', data),
}
