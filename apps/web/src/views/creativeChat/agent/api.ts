const base = () => (import.meta.env.VITE_GLOB_API_URL || '/api').replace(/\/$/, '')
export async function agentFetch(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`${base()}${path}`, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Website-Domain': window.location.origin,
      ...options.headers,
    },
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(String(error?.message || `请求失败（${response.status}）`).slice(0, 500))
  }
  return response
}
export async function agentJson(path: string, token: string, body?: unknown, signal?: AbortSignal) {
  const response = await agentFetch(path, token, {
    method: body === undefined ? 'GET' : 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal,
  })
  const json = await response.json()
  if (json.success === false || Number(json.code) >= 400)
    throw new Error(String(json.message || '请求未成功').slice(0, 500))
  return json.data ?? json
}
/** Existing chat endpoint emits NDJSON; require its billing-complete is_end marker, not a partial answer. */
export async function readChatStream(response: Response, signal: AbortSignal, onText?: (text: string) => void) {
  if (!response.body) throw new Error('对话未返回内容')
  const reader = response.body.getReader(),
    decoder = new TextDecoder()
  let buffer = '',
    text = '',
    ended = false,
    size = 0
  const consume = (raw: string) => {
    const line = raw.trim().replace(/^data:\s*/, '')
    if (!line || line === '[DONE]' || line.startsWith('event:')) return
    const value = JSON.parse(line)
    if (value.code >= 400 || value.success === false)
      throw new Error(String(value.message || '对话模型调用失败').slice(0, 500))
    if (typeof value.text === 'string') {
      text = value.text
      onText?.(text)
    }
    if (value.is_end === true) ended = true
  }
  try {
    while (true) {
      if (signal.aborted) throw new DOMException('已停止', 'AbortError')
      const { value, done } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      size += value?.byteLength || 0
      if (size > 2_000_000) throw new Error('本次对话内容过长，请缩小任务范围')
      let index: number
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index)
        buffer = buffer.slice(index + 1)
        consume(line)
      }
      if (done) break
    }
    if (buffer.trim()) consume(buffer)
    if (!ended || !text.trim()) throw new Error('模型响应中断，未自动重复调用；请重试对话')
    return text
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
export async function callChat(
  model: string,
  prompt: string,
  systemMessage: string,
  token: string,
  signal: AbortSignal,
  images: string[] = [],
  onText?: (text: string) => void,
) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal.addEventListener('abort', abort, { once: true })
  if (signal.aborted) controller.abort()
  const timeout = setTimeout(abort, 240000)
  try {
    const response = await agentFetch('/chatgpt/chat-process', token, {
      method: 'POST',
      signal: controller.signal,
      body: JSON.stringify({
        model,
        prompt,
        systemMessage,
        options: { model, enableTools: false, usingNetwork: false },
        ...(images.length ? { file_url: images.slice(0, 4) } : {}),
      }),
    })
    return await readChatStream(response, controller.signal, onText)
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', abort)
  }
}
