import { createParser } from 'eventsource-parser'
import { getToken } from '@/store/modules/auth/helper'

export class MediaTaskStream extends EventTarget {
  private readonly abort = new AbortController()
  onmessage?: (event: MessageEvent) => void
  onerror?: (status?: number) => void

  constructor(path: string) {
    super()
    queueMicrotask(() => { if (!this.abort.signal.aborted) void this.open(path) })
  }

  close() { this.abort.abort() }

  private async open(path: string) {
    let status: number | undefined
    try {
      const base = String(import.meta.env.VITE_GLOB_API_URL || '/api').replace(/\/$/, '')
      const url = new URL(base + path, window.location.href)
      const token = getToken()
      if (url.origin !== window.location.origin || !token) { status = 401; throw new Error('session required') }
      const response = await fetch(url, { headers: { Accept: 'text/event-stream', Authorization: 'Bearer ' + token },
        signal: this.abort.signal, cache: 'no-store', redirect: 'error' })
      status = response.status
      if (!response.ok || !response.body || !response.headers.get('content-type')?.startsWith('text/event-stream')) {
        throw new Error('stream unavailable')
      }
      const parser = createParser(event => {
        if (event.type !== 'event' || this.abort.signal.aborted) return
        if (event.event === 'denied') {
          this.close()
          this.onerror?.(403)
          return
        }
        const message = new MessageEvent(event.event || 'message', { data: event.data })
        if (message.type === 'message') this.onmessage?.(message)
        this.dispatchEvent(message)
      })
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      try {
        while (!this.abort.signal.aborted) {
          const { done, value } = await reader.read()
          if (done) break
          parser.feed(decoder.decode(value, { stream: true }))
        }
      } finally { reader.releaseLock() }
    } catch {}
    if (!this.abort.signal.aborted) this.onerror?.(status)
  }
}
