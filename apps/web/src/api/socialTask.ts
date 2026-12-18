import { get, post } from '@/utils/request'

export interface SocialTaskStatus {
  hasCompleted: boolean
  hasPending: boolean
  stage: string | null
  postLink: string | null
}

export interface SubmitSocialTaskResponse {
  success: boolean
  message: string
  newBalance: {
    model3Count: number
    model4Count: number
    drawMjCount: number
  }
  rewardAmount: number
}

/* 提交社交任务链接 */
export function submitSocialTaskAPI(data: { link: string }): Promise<any> {
  return post({
    url: '/social-task/submit',
    data,
  })
}

/* 获取用户任务状态 */
export function fetchSocialTaskStatusAPI(): Promise<any> {
  return get({
    url: '/social-task/status',
  })
}
