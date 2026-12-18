import post from '@/utils/request'

export function cancelTask(data: { category: 'image'|'video'|'music'|'process'|'pic', id: number }) {
  return post({ url: '/task/cancel', data })
}

export function deleteTask(data: { category: 'image'|'video'|'music'|'process'|'pic', id: number }) {
  return post({ url: '/task/delete', data })
}
