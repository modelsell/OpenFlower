import type { Response } from '@/utils/request'

export type ResData<T = any> = Pick<Response<T>, 'success' | 'message' | 'data'>
