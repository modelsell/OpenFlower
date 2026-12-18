import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('@/api', () => ({ fetchChatAPIProcess: vi.fn() }))
import { fetchChatAPIProcess } from '@/api'
import { useLLM } from '../src/views/canvas/composables/useLLM'

const chatRequest = vi.mocked(fetchChatAPIProcess)
function fixture() {
  const currentCanvasId = { value: 'canvas-1' }
  const node = { content: '原始内容', isLoading: false, error: null } as Record<string, any>
  const deps = {
    currentCanvasId,
    updateNodeData: vi.fn((_id: string, data: any) => Object.assign(node, data)),
    safeSendCanvasCollabEvent: vi.fn(),
    setEdgesRunningFor: vi.fn(),
    propagateText: vi.fn(),
    refreshBalance: vi.fn(),
  }
  return { api: useLLM(deps), deps, node, currentCanvasId }
}
function emit(request: any, data: Record<string, any>) {
  request.onDownloadProgress({ currentTarget: { responseText: JSON.stringify(data) } })
}

describe('canvas Agent strict text generation', () => {
  beforeEach(() => { chatRequest.mockReset() })
  afterEach(() => { vi.unstubAllGlobals() })

  it('reports empty model output as an error without writing the prompt or changing downstream nodes', async () => {
    chatRequest.mockResolvedValue({ data: '' } as any)
    const { api, node, deps } = fixture()
    await expect(api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true, propagateText: false })).rejects.toThrow('模型未返回有效文本')
    expect(node.content).toBe('原始内容')
    expect(node.isLoading).toBe(false)
    expect(node.error.message).toContain('模型未返回有效文本')
    expect(deps.propagateText).not.toHaveBeenCalled()
    expect(deps.refreshBalance).toHaveBeenCalled()
  })

  it('keeps streaming text busy until completion and suppresses implicit downstream propagation for Agent calls', async () => {
    const { api, node, deps } = fixture()
    chatRequest.mockImplementation(async (request: any) => {
      emit(request, { text: '实际结果' })
      expect(node.isLoading).toBe(true)
      return {} as any
    })
    await api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true, propagateText: false })
    expect(node).toMatchObject({ content: '实际结果', isLoading: false, error: null })
    expect(deps.propagateText).not.toHaveBeenCalled()
    expect(chatRequest).toHaveBeenCalledWith(expect.objectContaining({ prompt: '用户提示词', canvasId: 'canvas-1', options: expect.objectContaining({ model: 'chat-a' }) }))
  })

  it('rejects a streamed provider error after partial output instead of claiming completion', async () => {
    chatRequest.mockImplementation(async (request: any) => {
      emit(request, { text: '部分结果' })
      emit(request, { code: 500, message: '上游超时' })
      return {} as any
    })
    const { api, node, deps } = fixture()
    await expect(api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true, propagateText: false })).rejects.toThrow('上游超时')
    expect(node).toMatchObject({ content: '部分结果', isLoading: false, error: { message: '上游超时' } })
    expect(deps.propagateText).not.toHaveBeenCalled()
  })

  it('does not accept whitespace as a completed Agent generation', async () => {
    chatRequest.mockImplementation(async (request: any) => { emit(request, { text: '   ' }); return {} as any })
    const { api } = fixture()
    await expect(api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true })).rejects.toThrow('模型未返回有效文本')
  })

  it('preserves the legacy manual send defaults', async () => {
    chatRequest.mockResolvedValue({} as any)
    const { api, node, deps } = fixture()
    await api.send('n1', 'chat-a', '用户提示词', 'canvas-1')
    expect(node).toMatchObject({ content: '用户提示词', isLoading: false, error: null })
    expect(deps.propagateText).toHaveBeenCalledWith('n1', '用户提示词')
  })

  it('never applies an old canvas stream after switching canvases', async () => {
    const { api, node, deps, currentCanvasId } = fixture()
    chatRequest.mockImplementation(async (request: any) => {
      currentCanvasId.value = 'canvas-2'
      deps.updateNodeData.mockClear()
      deps.safeSendCanvasCollabEvent.mockClear()
      emit(request, { text: '旧画布结果' })
      return {} as any
    })
    await expect(api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true, propagateText: false })).rejects.toThrow()
    expect(deps.updateNodeData).not.toHaveBeenCalled()
    expect(deps.safeSendCanvasCollabEvent).not.toHaveBeenCalled()
    expect(deps.propagateText).not.toHaveBeenCalled()
    expect(node.content).toBe('原始内容')
  })

  it('does not start or write a task when the captured account scope has already changed', async () => {
    const { api, deps } = fixture()
    await expect(api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true, isCurrent: () => false })).rejects.toThrow('账号或画布已切换')
    expect(chatRequest).not.toHaveBeenCalled()
    expect(deps.updateNodeData).not.toHaveBeenCalled()
    expect(deps.safeSendCanvasCollabEvent).not.toHaveBeenCalled()
  })

  it('blocks stream and final writes when account changes while the same canvas remains open', async () => {
    let current = true
    const { api, deps, node } = fixture()
    chatRequest.mockImplementation(async (request: any) => {
      current = false
      deps.updateNodeData.mockClear()
      deps.safeSendCanvasCollabEvent.mockClear()
      emit(request, { text: '旧账号的结果' })
      return {} as any
    })
    await expect(api.send('n1', 'chat-a', '用户提示词', 'canvas-1', { requireOutput: true, isCurrent: () => current })).rejects.toThrow('账号或画布已切换')
    expect(node.content).toBe('原始内容')
    expect(deps.updateNodeData).not.toHaveBeenCalled()
    expect(deps.safeSendCanvasCollabEvent).not.toHaveBeenCalled()
    expect(deps.propagateText).not.toHaveBeenCalled()
  })

  it('rechecks identity after asynchronous reference conversion and before a paid text request', async () => {
    let current = true
    const { deps } = fixture()
    vi.stubGlobal('fetch', vi.fn(async () => {
      current = false
      throw new Error('reference unavailable')
    }))
    const api = useLLM({ ...deps, getImageRefs: () => ['https://cdn.example.com/reference.png'] })
    await expect(api.send('n1', 'gemini-test', '用户提示词', 'canvas-1', { requireOutput: true, isCurrent: () => current })).rejects.toThrow('账号或画布已切换')
    expect(chatRequest).not.toHaveBeenCalled()
  })
});
