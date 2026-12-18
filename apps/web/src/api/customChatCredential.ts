import { del, get, post } from '@/utils/request'

export interface CustomChatCredentialStatus {
  baseUrl: string
  enabled: boolean
  hasApiKey: boolean
  maskedApiKey: string
  updatedAt: string | null
}

export function fetchCustomChatCredential() {
  return get<CustomChatCredentialStatus>({ url: '/customChatCredential' })
}

export function saveCustomChatCredential(data: { baseUrl: string; apiKey?: string; enabled: boolean }) {
  return post<CustomChatCredentialStatus>({ url: '/customChatCredential', data })
}

export function deleteCustomChatCredential() {
  return del<CustomChatCredentialStatus>({ url: '/customChatCredential' })
}

export function testCustomChatCredential(model: string) {
  return post<{ ok: boolean; latencyMs: number }>({ url: '/customChatCredential/test', data: { model } })
}
