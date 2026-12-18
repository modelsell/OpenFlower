import { get } from '@/utils/request'

/* get notice */
export function fetchGetGlobalNoticeAPI<T>() {
  return get<T>({
    url: '/config/notice',
  })
}
