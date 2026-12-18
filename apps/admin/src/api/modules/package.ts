import api from '../index'

interface PackageSettings {
  name?: string | null
  price?: number | null
  model3Count: number | null
  model4Count: number | null
  drawMjCount: number | null
}

export default {
  queryAllPackage: (params: Api.ListQuery) => api.get('crami/queryAllPackage', { params }),
  updatePackage: (data: PackageSettings & { id: number }) => api.post('crami/updatePackage', data),
  createPackage: (data: PackageSettings) => api.post('crami/createPackage', data),
  delPackage: (data: { id: number }) => api.post('crami/delPackage', data),
  queryAllCrami: (params: Api.ListQuery) => api.get('crami/queryAllCrami', { params }),
  delCrami: (data: { id: number }) => api.post('crami/delCrami', data),
  createCrami: (data: { packageId: number | null; count: number; drawMjCount: number; model3Count: number; model4Count: number }) => api.post('crami/createCrami', data),
  batchDelCrami: (data: { ids: number[] }) => api.post('crami/batchDelCrami', data),
}
