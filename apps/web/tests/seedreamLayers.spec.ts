import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildSeedreamLayerNodes, readSeedreamLayers } from '../src/views/canvas/composables/utils/seedreamLayers'
import { useImageGen } from '../src/views/canvas/composables/useImageGen'

const api = vi.hoisted(() => ({ draw: vi.fn(), sse: vi.fn() }))
vi.mock('@/api/mjDraw', () => ({ fetchDrawTaskAPI: api.draw, fetchTaskProgressAPI: vi.fn() }))
vi.mock('@/api/sse/fetchsse', () => ({ fetchSSE: api.sse }))
vi.mock('@/api/imgActions', () => ({ default: { modifyPic: vi.fn() } }))
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => ({ token: 'test-token' }) }))

const layers = [
  { url: 'https://assets.example.com/title.png', z_index: 1, name: '标题', description: '透明文字层', size: '2406x498', output_format: 'png', bounding_box: { absolute: [384, 120, 1653, 382], normalized: [188, 59, 807, 186] } },
  { url: 'https://assets.example.com/base.jpeg', z_index: 0, size: '2048x2048', output_format: 'jpeg' },
]
beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); api.sse.mockImplementation(() => new Promise(() => {})) })
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers() })

describe('Seedream layer results', () => {
  it('preserves all layer metadata in stacking order and ignores ordinary image galleries', () => {
    expect(readSeedreamLayers({ layers })).toEqual([layers[1], layers[0]])
    expect(readSeedreamLayers({ layers: [], imageUrls: layers })).toEqual([layers[1], layers[0]])
    expect(readSeedreamLayers({ imageUrls: [{ url: 'https://example.com/a.png' }] })).toEqual([])
    expect(readSeedreamLayers({ layers: [{ url: 'javascript:bad', z_index: 0 }] })).toEqual([])
  })

  it('creates a stable group with independently editable images and their original placement metadata', () => {
    const source = { id: 'source', position: { x: 50, y: 80 }, style: { width: '240px' }, data: { imgGenInfo: { mode: 'dola-seedream-5-0-pro-260628', layerDecomposition: true } } }
    const nodes = buildSeedreamLayerNodes(source, readSeedreamLayers({ layers }), 'db:42')
    expect(nodes).toHaveLength(3)
    expect(nodes[0].data.members).toEqual(nodes.slice(1).map(node => node.id))
    expect(nodes[1].data).toMatchObject({ title: '底图', content: layers[1].url })
    expect(nodes[2].data).toMatchObject({ title: '标题', seedreamLayer: layers[0], imgGenInfo: { layerDecomposition: false, referenceImages: [layers[0].url] } })
    expect(nodes[1].position).not.toEqual(nodes[2].position)
    expect(buildSeedreamLayerNodes(source, readSeedreamLayers({ layers }), 'db:42').map(node => node.id)).toEqual(nodes.map(node => node.id))
    expect(nodes.every(node => !node.data.imgTaskId && !node.data.currentGenerationRunId)).toBe(true)
  })

  it.each(['task', 'db'])('retains and imports every layer once from the %s result stream', kind => {
    const node: any = { id: 'source', data: {} }
    const onImageLayers = vi.fn()
    const generator = useImageGen({ updateNodeData: (_id, patch) => Object.assign(node.data, patch), findNode: () => node, setEdgesRunningFor: vi.fn(), safeSendCanvasCollabEvent: vi.fn(), onImageLayers })
    if (kind === 'task') void generator.resumeByTask('source', '42')
    else void generator.resumeByDbId('source', 42)
    const options = api.sse.mock.calls[0][1]
    const event = JSON.stringify({ type: 'result', data: { imageUrl: layers[1].url, imageUrls: [layers[1], layers[0]], layers } })
    options.onMessage(event)
    options.onMessage(event)
    expect(node.data.seedreamLayers).toEqual([layers[1], layers[0]])
    expect(node.data.contentImages).toEqual([layers[1].url, layers[0].url])
    expect(onImageLayers).toHaveBeenCalledTimes(1)
    expect(onImageLayers).toHaveBeenCalledWith('source', [layers[1], layers[0]], `${kind}:42`)
  })

  it('does not import old layers after switching canvas or account', () => {
    const currentCanvasId = { value: 'a' }
    let userId = '1'
    const onImageLayers = vi.fn()
    const generator = useImageGen({ currentCanvasId, getUserId: () => userId, updateNodeData: vi.fn(), setEdgesRunningFor: vi.fn(), safeSendCanvasCollabEvent: vi.fn(), onImageLayers })
    void generator.resumeByDbId('source', 42)
    currentCanvasId.value = 'b'
    userId = '2'
    api.sse.mock.calls[0][1].onMessage(JSON.stringify({ type: 'result', data: { imageUrl: layers[1].url, layers } }))
    expect(onImageLayers).not.toHaveBeenCalled()
  })
})
