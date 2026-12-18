import api from '../index'

interface KeyValue {
  configKey: string
  configVal: unknown
}

export default {
  queryAllConfig: () => api.get('config/queryAll'),
  queryGptKeys: () => api.get('config/queryGptKeys'),
  setGptKeys: (data: { configs: Array<{ configKey: string; configVal: string; status: number }> }) =>
    api.post('config/setGptKeys', data),
  queryConfig: (data: { keys: string[] }) => api.post('config/query', data),
  queryNoticeConfig: (data: { keys: string[] }) => api.post('config/queryNotice', data),
  copyright: () => api.get('config/copyright'),
  setConfig: (data: { settings: KeyValue[] }) => api.post('config/set', data),
  setNoticeConfig: (data: { settings: KeyValue[] }) => api.post('config/setNotice', data),
}

export function fotmatSetting(settings: Record<string, unknown>): KeyValue[] {
  return Object.entries(settings).map(([configKey, configVal]) => ({ configKey, configVal }))
}
