import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildSeedreamFocusInstruction, normalizeSeedreamFocusPoint } from '../src/views/canvas/composables/utils/seedreamFocusPrompt'
import { useImageGen } from '../src/views/canvas/composables/useImageGen'

const api = vi.hoisted(() => ({ draw: vi.fn() }))
vi.mock('@/api/mjDraw', () => ({ fetchDrawTaskAPI: api.draw, fetchTaskProgressAPI: vi.fn() }))
vi.mock('@/api/sse/fetchsse', () => ({ fetchSSE: vi.fn() }))
vi.mock('@/api/imgActions', () => ({ default: { modifyPic: vi.fn() } }))
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => ({ token: 'test-token' }) }))

beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); api.draw.mockResolvedValue({ data: {} }) })
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers() })

const firstUrl = 'https://assets.example.com/first.png'
const secondUrl = 'https://assets.example.com/second.png'

describe('Seedream focus coordinates', () => {
  it('converts image-relative points to rounded and clamped 0–1000 coordinates', () => {
    expect(normalizeSeedreamFocusPoint({ x: 0.1236, y: 0.75 })).toEqual([124, 750])
    expect(normalizeSeedreamFocusPoint({ x: -0.01, y: 1.5 })).toEqual([0, 1000])
    expect(normalizeSeedreamFocusPoint({ x: Number.NaN, y: 0.5 })).toBeNull()
    expect(normalizeSeedreamFocusPoint({ x: 0.5, y: Number.POSITIVE_INFINITY })).toBeNull()
  })

  it('uses the final reference order for separate selections with the same label', () => {
    const sourceUrls: Record<string, string> = { first: firstUrl, second: secondUrl }
    const prompt = buildSeedreamFocusInstruction([
      { sourceNodeId: 'first', label: 'flower', point: { x: 0.1, y: 0.2 } },
      { sourceNodeId: 'second', label: 'flower', point: { x: 0.7, y: 0.8 } },
    ], [secondUrl, firstUrl], id => sourceUrls[id])
    expect(prompt).toContain('图 2 <point>100 200</point> "flower"')
    expect(prompt).toContain('图 1 <point>700 800</point> "flower"')
    expect(prompt).toContain('Remove any red selection marks from the output')
  })

  it.each(['missing-source', 'not-submitted', 'stale-image', 'invalid-point'])
  ('falls back to the semantic label for %s instead of guessing a reference', reason => {
    const prompt = buildSeedreamFocusInstruction([
      {
        sourceNodeId: 'first', label: 'flower',
        ...(reason === 'stale-image' ? { sourceUrl: secondUrl } : {}),
        point: { x: reason === 'invalid-point' ? Number.NaN : 0.5, y: 0.5 },
      },
    ], reason === 'not-submitted' ? [secondUrl] : [firstUrl], () => reason === 'missing-source' ? '' : firstUrl)
    expect(prompt).toContain('Focus on the "flower" area of the reference image')
    expect(prompt).not.toContain('<point>')
  })

  it('preserves an unmatched semantic selection alongside a matched native point', () => {
    const prompt = buildSeedreamFocusInstruction([
      { sourceNodeId: 'first', label: 'flower', point: { x: 0.1, y: 0.2 } },
      { sourceNodeId: 'missing', label: 'vase', point: { x: 0.7, y: 0.8 } },
    ], [firstUrl], id => id === 'first' ? firstUrl : '')
    expect(prompt).toContain('图 1 <point>100 200</point> "flower"')
    expect(prompt).toContain('Focus on the "vase" area of the reference image')
    expect(prompt).not.toContain('<point>700 800</point>')
  })
})

describe('Seedream focus request integration', () => {
  function generator() {
    const nodes: Record<string, any> = {
      target: { id: 'target', data: {} },
      first: { id: 'first', data: { content: firstUrl } },
      second: { id: 'second', data: { content: secondUrl } },
    }
    return useImageGen({
      updateNodeData: (id, patch) => Object.assign(nodes[id].data, patch),
      findNode: id => nodes[id],
      setEdgesRunningFor: vi.fn(), safeSendCanvasCollabEvent: vi.fn(),
    })
  }

  it.each(['dola-seedream-5-0-flash-260915', 'dola-seedream-5-0-pro-260628'])
  ('binds native points to filtered submitted references for %s', async model => {
    await generator().send('target', 'change to blue', model, '1:1', '2K', ['blob:pending', firstUrl, secondUrl], undefined, {
      focusRefs: [{ sourceNodeId: 'second', label: 'vase', point: { x: 0.125, y: 0.75 } }],
    })
    const request = api.draw.mock.calls[0][0]
    expect(request.image).toEqual([firstUrl, secondUrl])
    expect(request.prompt).toContain('图 2 <point>125 750</point> "vase"')
    expect(request.prompt).toContain('Remove any red selection marks from the output')
    expect(request.prompt).not.toContain('图 3')
  })

  it.each(['gemini-nano-banana-2.1', 'doubao-seedream-5-0'])
  ('retains existing semantic focus behavior for %s', async model => {
    await generator().send('target', 'change to blue', model, '1:1', '2K', [firstUrl], undefined, {
      focusRefs: [{ sourceNodeId: 'first', label: 'vase', point: { x: 0.125, y: 0.75 } }],
    })
    const request = api.draw.mock.calls[0][0]
    expect(request.prompt).toContain('Focus on the "vase" area of the reference image')
    expect(request.prompt).not.toContain('<point>')
  })
})
