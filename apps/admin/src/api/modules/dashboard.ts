import api from '../index'

export default {
  getBaseInfo: (params?: any) => api.get('/statistic/base', { params }),
  getChatStatistic: (params?: any) => api.get('/statistic/chatStatistic', { params }),
  getBaiduVisit: (params?: any) => api.get('/statistic/baiduVisit', { params }),
  getVideoStatistic: (params?: any) => api.get('/statistic/videoStatistic', { params }),
  // 方向 B 新增：按日期范围查询
  getBaseInfoByRange: (params: { startDate: string; endDate: string }) =>
    api.get('/statistic/baseByRange', { params }),
  getChatStatisticByRange: (params: { startDate: string; endDate: string }) =>
    api.get('/statistic/chatByRange', { params }),
  getRevenueStatistic: (params: { startDate: string; endDate: string; groupBy?: 'package' | 'channel' }) =>
    api.get('/statistic/revenue', { params }),
  getUsageStatistic: (params: { startDate: string; endDate: string }) =>
    api.get('/statistic/usage', { params }),
  getTaskQualityStatistic: (params: { startDate: string; endDate: string }) =>
    api.get('/statistic/taskQuality', { params }),
  getTaskFailures: (params: { startDate?: string; endDate?: string; taskType?: string; model?: string; reasonKeyword?: string; page?: number; size?: number }) =>
    api.get('/statistic/taskFailures', { params }),
}
