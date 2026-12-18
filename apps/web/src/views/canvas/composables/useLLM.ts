import { fetchChatAPIProcess } from '@/api'

export type CanvasLLMSendOptions = { requireOutput?: boolean; propagateText?: boolean; isCurrent?: () => boolean }

export function useLLM(deps: { currentCanvasId?: { value: string | null }; updateNodeData: (id: string, data: any) => void; setEdgesRunningFor: (id: string, running: boolean) => void; safeSendCanvasCollabEvent: (type: string, payload: any) => void; propagateText?: (id: string, text: string) => void; getImageRefs?: (nodeId: string) => string[]; refreshBalance?: () => void }) {
  const controllers: Record<string, AbortController | null> = {}
  const lastContentBroadcastAt: Record<string, number> = {}
  const isGeminiModel = (model?: string) => !!(model && /gemini/i.test(model))
  const refreshBalance = () => {
    try {
      deps.refreshBalance?.()
    }
    catch { }
  }

  function isCurrentCanvas(canvasId?: string, opts: CanvasLLMSendOptions = {}) {
    try { if (opts.isCurrent && !opts.isCurrent()) return false } catch { return false }
    return !canvasId || !deps.currentCanvasId || String(deps.currentCanvasId.value || '') === String(canvasId || '')
  }

  function updateIfCurrent(canvasId: string | undefined, id: string, data: any, opts: CanvasLLMSendOptions = {}) {
    if (!isCurrentCanvas(canvasId, opts)) return false
    deps.updateNodeData(id, data)
    return true
  }

  function sendIfCurrent(canvasId: string | undefined, type: string, payload: any, opts: CanvasLLMSendOptions = {}) {
    if (!isCurrentCanvas(canvasId, opts)) return false
    deps.safeSendCanvasCollabEvent(type, payload)
    return true
  }

  async function toDataUrl(url: string): Promise<string> {
    if (!url) return url
    if (url.startsWith('data:')) return url
    const res = await fetch(url)
    const blob = await res.blob()
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('base64 convert failed'))
      reader.readAsDataURL(blob)
    })
  }

  async function call(nodeId: string, model: string, prompt: string, controller?: AbortController, canvasId?: string, opts: CanvasLLMSendOptions = {}): Promise<string> {
    let content = ''
    let firstChunk = false
    let streamError = ''
    const refs = deps.getImageRefs ? deps.getImageRefs(nodeId) : []
    let file_url = Array.isArray(refs) && refs.length ? refs : undefined
    if (file_url && isGeminiModel(model)) {
      try {
        const converted = await Promise.all(
          file_url.map(async (u) => {
            try { return await toDataUrl(String(u || '')) } catch { return String(u || '') }
          }),
        )
        file_url = converted.filter((u) => !!u)
      } catch { }
    }
    // Reference conversion can outlive the initiating account/canvas. Check again before a billable request.
    if (!isCurrentCanvas(canvasId, opts)) throw new Error('账号或画布已切换，文本生成已停止')
    await fetchChatAPIProcess<any>({
      prompt, options: ({ temperature: 1, model } as any), canvasId, file_url, signal: controller?.signal as any,
      onDownloadProgress: (evt: any) => {
        if (!isCurrentCanvas(canvasId, opts)) return
        const xhr = evt?.event?.currentTarget || evt?.currentTarget
        const txt = xhr?.responseText || ''
        if (!txt) return
        try {
          const lines = txt.trim().split('\n').filter(Boolean)
          const data = JSON.parse(lines[lines.length - 1])
          if (opts.requireOutput && (Number(data?.code) >= 400 || data?.error)) {
            streamError = String(data?.error?.message || data?.message || '文本生成失败，请稍后重试')
            return
          }
          const nextContent = data?.text ?? data?.result
          if (opts.requireOutput && typeof nextContent !== 'string') return
          content = nextContent ?? content
          updateIfCurrent(canvasId, nodeId, { content } as any, opts)
          const now = Date.now()
          const prev = lastContentBroadcastAt[nodeId] || 0
          if (now - prev > 400) {
            try { sendIfCurrent(canvasId, 'node_update', { id: nodeId, patch: { data: { content } } }, opts) } catch { }
            lastContentBroadcastAt[nodeId] = now
          }
          if (!firstChunk && content && !opts.requireOutput) {
            firstChunk = true
            updateIfCurrent(canvasId, nodeId, { isLoading: false } as any, opts)
            sendIfCurrent(canvasId, 'node_update', { id: nodeId, patch: { data: { isLoading: false } } }, opts)
          }
        } catch { }
      },
    } as any)
    if (!isCurrentCanvas(canvasId, opts)) throw new Error('账号或画布已切换，文本生成已停止')
    if (opts.requireOutput && (streamError || typeof content !== 'string' || !content.trim())) {
      throw new Error(streamError || '模型未返回有效文本，未将提示词作为生成结果')
    }
    try { if (content) sendIfCurrent(canvasId, 'node_update', { id: nodeId, patch: { data: { content } } }, opts) } catch { }
    return content || prompt
  }

  async function send(nodeId: string, model: string, prompt: string, canvasId?: string, opts: CanvasLLMSendOptions = {}) {
    if (!nodeId || !prompt) return
    if (!isCurrentCanvas(canvasId, opts)) throw new Error('账号或画布已切换，文本生成已停止')
    deps.updateNodeData(nodeId, { isLoading: true, error: null } as any)
    deps.safeSendCanvasCollabEvent('node_update', { id: nodeId, patch: { data: { isLoading: true, error: null } } })
    deps.setEdgesRunningFor(nodeId, true)
    deps.updateNodeData(nodeId, { llmInfo: { model, prompt, time: Date.now() } } as any)
    const controller = new AbortController()
    controllers[nodeId] = controller
    let text = ''
    try { text = await call(nodeId, model, prompt, controller, canvasId, opts) } catch (err: any) {
      const eobj = typeof err === 'object' ? err : { message: String(err || '') }
      const msg = eobj?.message || '生成失败，请稍后重试'
      if (updateIfCurrent(canvasId, nodeId, { isLoading: false, error: { message: msg, code: eobj?.code } } as any, opts)) {
        sendIfCurrent(canvasId, 'node_update', { id: nodeId, patch: { data: { isLoading: false, error: { message: msg, code: eobj?.code } } } }, opts)
        deps.setEdgesRunningFor(nodeId, false)
      }
      if (controllers[nodeId] === controller) controllers[nodeId] = null
      refreshBalance()
      if (opts.requireOutput) throw new Error(msg)
      return
    }
    const llmData = { model, prompt, time: Date.now() }
    if (updateIfCurrent(canvasId, nodeId, { content: text, isLoading: false, error: null, llmInfo: llmData } as any, opts)) {
      try { if (opts.propagateText !== false) deps.propagateText?.(nodeId, text) } catch { }
      sendIfCurrent(canvasId, 'node_update', { id: nodeId, patch: { data: { content: text, isLoading: false, error: null, llmInfo: llmData } } }, opts)
      deps.setEdgesRunningFor(nodeId, false)
    }
    if (controllers[nodeId] === controller) controllers[nodeId] = null
    refreshBalance()
  }

  function stop(nodeId: string) {
    if (!nodeId) return
    try { controllers[nodeId]?.abort?.() } catch { }
    deps.updateNodeData(nodeId, { isLoading: false } as any)
    deps.setEdgesRunningFor(nodeId, false)
    deps.safeSendCanvasCollabEvent('node_update', { id: nodeId, patch: { data: { isLoading: false } } })
    controllers[nodeId] = null
    refreshBalance()
  }

  return { send, stop }
}
