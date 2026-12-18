import { describe, expect, it, vi } from 'vitest'
import MarkdownIt from 'markdown-it'
import { externalLinks } from '@/utils/markdown'
import { getBatchTaskList, getBatchTaskDetail, downloadBatchTask } from '@/api/mjBatch'
import { downloadTaskFile } from '@/api/workflow'
import { fetchSSE } from '@/api/sse/fetchsse'
import { get } from '@/utils/request'

const { transport, auth } = vi.hoisted(() => ({
  transport: { get: vi.fn(), post: vi.fn() },
  auth: { loadInit: true, removeToken: vi.fn(), setLoginDialog: vi.fn() },
}))
vi.mock('@/utils/request/axios', () => ({ default: transport }))
vi.mock('@/store', () => ({ useAuthStore: () => auth }))

describe('API response contracts', () => {
  it('preserves exactly one response envelope for list, detail and signed download URLs', async () => {
    const item = { id: 7, name: 'Batch' }
    const reply = (data: unknown) => ({ data: { code: 200, success: true, message: null, data } })
    transport.get
      .mockResolvedValueOnce(reply({ items: [item], total: 1 }))
      .mockResolvedValueOnce(reply({ ...item, subTasks: [] }))
      .mockResolvedValueOnce(reply('https://example.org/download.zip'))

    const list = await getBatchTaskList({ page: 1, size: 8 })
    expect(transport.get).toHaveBeenCalledWith('/mj-batch/list', expect.objectContaining({ params: { page: 1, size: 8 } }))
    expect(list.data.items[0]).toEqual(item)
    const detail = await getBatchTaskDetail(list.data.items[0].id)
    expect(detail.data.subTasks).toEqual([])
    expect((await downloadBatchTask(detail.data.id)).data).toBe('https://example.org/download.zip')
    expect(transport.get).toHaveBeenLastCalledWith('/mj-batch/7/download', expect.any(Object))
  })

  it('requests binary workflow files without interpreting them as JSON', async () => {
    const file = new Blob(['test'])
    transport.post.mockResolvedValueOnce({ data: file })
    expect(await downloadTaskFile('task', 'out')).toBe(file)
    expect(transport.post).toHaveBeenCalledWith('/workflow/task/download', { taskId: 'task', fileId: 'out' }, { responseType: 'blob' })
  })

  it('handles an unauthorized response even if the server supplied no body', async () => {
    transport.get.mockRejectedValueOnce({ response: { status: 401 }, message: 'Unauthorized' })
    await expect(get({ url: '/auth/getInfo' })).rejects.toThrow('Unauthorized')
    expect(auth.removeToken).toHaveBeenCalledOnce()
    expect(auth.setLoginDialog).toHaveBeenCalledWith(true)
  })

  it('reports a missing SSE stream before creating a reader', async () => {
    const onMessage = vi.fn()
    await expect(fetchSSE('/events', { onMessage }, async () => new Response(null, { status: 204 })))
      .rejects.toThrow('Missing response stream')
    expect(onMessage).not.toHaveBeenCalled()
  })
})

describe('links in rendered Markdown', () => {
  it('keeps opener isolation, escaping and Markdown URL validation', () => {
    const md = new MarkdownIt().use(externalLinks)
    const html = md.render('[link](https://example.org/?a=1&b=2) [bad](javascript:alert(1))')
    expect(html).toContain('href="https://example.org/?a=1&amp;b=2"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener"')
    expect(html).not.toContain('href="javascript:')
  })
})
