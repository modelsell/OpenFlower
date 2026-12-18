import { del, get, post } from '@/utils/request'

export interface ModelsellCredentialStatus {
  baseUrl: string
  enabled: boolean
  hasApiKey: boolean
  maskedApiKey: string
  updatedAt: string | null
  executionMode: ModelsellExecutionMode
  supplierSelectionSupported?: boolean
  supplierGroup?: string
  supplierRoutingStrategy?: ModelsellRoutingStrategy | ''
  supplierAuthorizationRequired?: boolean
  managementWorkspaceId?: number
}

export interface ModelsellSupplierPrice {
  model: string
  unit: 'USD/1M tokens' | 'USD/request' | 'USD/image' | 'dynamic'
  billing_mode?: string
  input_price?: number
  output_price?: number
  request_price?: number
  image_price?: number
}

export interface ModelsellSupplier {
  group: string
  description: string
  models: ModelsellSupplierPrice[]
}

export type ModelsellRoutingStrategy = 'smart_auto' | 'price_first' | 'speed_first' | 'success_first'

export interface ModelsellRoutingOption {
  strategy: ModelsellRoutingStrategy
  name: string
  description: string
}

export interface ModelsellSupplierCatalog {
  selectedGroup: string
  selectedRoutingStrategy?: ModelsellRoutingStrategy | ''
  routingStrategies?: ModelsellRoutingOption[]
  suppliers: ModelsellSupplier[]
}

export function fetchModelsellSuppliers() {
  return get<ModelsellSupplierCatalog>({ url: '/modelsell/suppliers' })
}

export function selectModelsellSupplier(group: string, routingStrategy?: ModelsellRoutingStrategy) {
  return post<ModelsellCredentialStatus>({ url: '/modelsell/supplier', data: { group, ...(routingStrategy ? { routingStrategy } : {}) } })
}

export type ModelsellExecutionMode = 'modelsell_key' | 'platform_subscription'

export function fetchModelsellCredential() {
  return get<ModelsellCredentialStatus>({ url: '/modelsell/credential' })
}

export function saveModelsellCredential(data: { baseUrl?: string; apiKey?: string; enabled: boolean }) {
  return post<ModelsellCredentialStatus>({ url: '/modelsell/credential', data })
}

export function setModelsellExecutionMode(mode: ModelsellExecutionMode) {
  return post<ModelsellCredentialStatus>({ url: '/modelsell/mode', data: { mode } })
}

export function deleteModelsellCredential() {
  return del<ModelsellCredentialStatus>({ url: '/modelsell/credential' })
}

export function testModelsellConnection() {
  return post<{ ok: boolean; latencyMs: number }>({ url: '/modelsell/test' })
}
