import { afterEach, describe, expect, it, vi } from 'vitest'
import { MediaTaskStream } from '../src/api/sse/mediaTaskStream'

vi.mock('@/store/modules/auth/helper', () => ({ getToken: () => 'synthetic-session' }))
afterEach(() => vi.unstubAllGlobals())
describe('authenticated media progress', () => {
  it('sends the session in the header and dispatches split progress and completion events', async () => {
    const chunks = ['data: {"progress":', '50}\n\nevent: end\ndata: {"state":"completed"}\n\n']
    const fetcher = vi.fn().mockResolvedValue(new Response(new ReadableStream({
      start(controller) { for (const part of chunks) controller.enqueue(new TextEncoder().encode(part)); controller.close() },
    }), { headers: { 'content-type': 'text/event-stream; charset=utf-8' } }))
    vi.stubGlobal('fetch', fetcher)
    const stream = new MediaTaskStream('/suno/stream/1')
    const received: string[] = []
    stream.onmessage = event => received.push(event.data)
    await new Promise<void>(resolve => stream.addEventListener('end', event => {
      received.push((event as MessageEvent).data); stream.close(); resolve()
    }))
    const [url, init] = fetcher.mock.calls[0]
    expect(url.search).toBe('')
    expect(init.headers.Authorization).toBe('Bearer synthetic-session')
    expect(received).toEqual(['{"progress":50}', '{"state":"completed"}'])
  })

  it('reports a revoked session without scheduling a follow-up task query', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('event: denied\ndata: {}\n\n', {
      headers: { 'content-type': 'text/event-stream' },
    })))
    const stream = new MediaTaskStream('/luma_video/stream/1')
    const code = await new Promise<number | undefined>(resolve => { stream.onerror = resolve })
    expect(code).toBe(403)
  })
})
