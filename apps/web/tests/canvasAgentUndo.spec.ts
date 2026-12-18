import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useCanvasUndoCommands, type CanvasUndoCommand } from '../src/views/canvas/composables/useCanvasUndoCommands'

function fixture(sendResult: boolean | (() => boolean) = true) {
  const nodes = ref<any[]>([
    { id: 'text-1', type: 'text', position: { x: 10, y: 20 }, data: { title: '修改后标题', content: '修改后内容', collaborator: '保留' } },
    { id: 'image-1', type: 'image', data: { title: '原图', content: 'https://example.com/image.png' } },
  ])
  const edges = ref<any[]>([{ id: 'edge-1', source: 'text-1', target: 'image-1' }])
  const graph = {
    addNodes: vi.fn((list: any[]) => { nodes.value = [...nodes.value, ...list] }),
    addEdges: vi.fn((list: any[]) => { edges.value = [...edges.value, ...list] }),
    removeNodesByIds: vi.fn((ids: string[]) => { nodes.value = nodes.value.filter(node => !ids.includes(node.id)) }),
    removeEdgeById: vi.fn((id: string) => { edges.value = edges.value.filter(edge => edge.id !== id) }),
    setNodes: vi.fn((list: any[]) => { nodes.value = list }),
  }
  const safeSendCanvasCollabEvent = vi.fn(() => typeof sendResult === 'function' ? sendResult() : sendResult)
  const afterApply = vi.fn()
  const warning = vi.fn()
  const undo = useCanvasUndoCommands({ nodes, edges, graph, safeSendCanvasCollabEvent, afterApply, message: { warning } })
  const node = () => nodes.value.find(item => item.id === 'text-1')!
  return { nodes, edges, graph, safeSendCanvasCollabEvent, afterApply, warning, undo, node }
}

describe('canvas Agent incremental text undo', () => {
  it('undoes and redoes only the changed title/content through Yjs node_update', () => {
    const { undo, node, nodes, safeSendCanvasCollabEvent, afterApply } = fixture()
    const peerNode = nodes.value[1]
    undo.recordNodeData('text-1', { title: '旧标题', content: '旧内容' }, { title: '修改后标题', content: '修改后内容' })
    undo.undoCanvas()
    expect(node().data).toEqual({ title: '旧标题', content: '旧内容', collaborator: '保留' })
    expect(nodes.value[1]).toBe(peerNode)
    expect(safeSendCanvasCollabEvent).toHaveBeenLastCalledWith('node_update', { id: 'text-1', patch: { data: { title: '旧标题', content: '旧内容' } } })
    expect(afterApply).toHaveBeenLastCalledWith('undo-undo', ['text-1'])
    undo.redoCanvas()
    expect(node().data).toEqual({ title: '修改后标题', content: '修改后内容', collaborator: '保留' })
    expect(safeSendCanvasCollabEvent).toHaveBeenLastCalledWith('node_update', { id: 'text-1', patch: { data: { title: '修改后标题', content: '修改后内容' } } })
  })

  it('does not overwrite collaborator content while reverting a title-only edit', () => {
    const { undo, node, safeSendCanvasCollabEvent } = fixture()
    undo.recordNodeData('text-1', { title: '旧标题' }, { title: '修改后标题' })
    node().data.content = '协作者正在写的新内容'
    undo.undoCanvas()
    expect(node().data.title).toBe('旧标题')
    expect(node().data.content).toBe('协作者正在写的新内容')
    expect(safeSendCanvasCollabEvent).toHaveBeenCalledWith('node_update', { id: 'text-1', patch: { data: { title: '旧标题' } } })
  })

  it('skips the whole text command if any changed field no longer matches the expected after value', () => {
    const { undo, node, graph, warning, safeSendCanvasCollabEvent } = fixture()
    undo.recordNodeData('text-1', { title: '旧标题', content: '旧内容' }, { title: '修改后标题', content: '修改后内容' })
    node().data.content = '协作者更新'
    undo.undoCanvas()
    expect(node().data.title).toBe('修改后标题')
    expect(node().data.content).toBe('协作者更新')
    expect(safeSendCanvasCollabEvent).not.toHaveBeenCalled()
    expect(graph.setNodes).not.toHaveBeenCalled()
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('避免覆盖'))
    expect(undo.undoPast.value).toHaveLength(1)
    expect(undo.undoFuture.value).toHaveLength(0)
  })

  it('skips redo if a collaborator changed a field after undo', () => {
    const { undo, node, graph, safeSendCanvasCollabEvent } = fixture()
    undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    undo.undoCanvas()
    node().data.content = '撤销后的协作编辑'
    graph.setNodes.mockClear()
    safeSendCanvasCollabEvent.mockClear()
    undo.redoCanvas()
    expect(node().data.content).toBe('撤销后的协作编辑')
    expect(graph.setNodes).not.toHaveBeenCalled()
    expect(safeSendCanvasCollabEvent).not.toHaveBeenCalled()
    expect(undo.undoFuture.value).toHaveLength(1)
    expect(undo.undoPast.value).toHaveLength(0)
  })

  it('never writes local data when Yjs rejects the undo and can retry after sync recovers', () => {
    let accepted = false
    const { undo, node, graph, afterApply, safeSendCanvasCollabEvent } = fixture(() => accepted)
    undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    undo.undoCanvas()
    expect(node().data.content).toBe('修改后内容')
    expect(graph.setNodes).not.toHaveBeenCalled()
    expect(afterApply).not.toHaveBeenCalled()
    expect(undo.undoFuture.value).toHaveLength(0)
    accepted = true
    undo.undoCanvas()
    expect(node().data.content).toBe('旧内容')
    expect(safeSendCanvasCollabEvent).toHaveBeenCalledTimes(2)
    expect(undo.undoFuture.value).toHaveLength(1)
  })

  it('does not change local data when the Yjs sender throws', () => {
    const { undo, node, graph } = fixture(() => { throw new Error('disconnected') })
    undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    undo.undoCanvas()
    expect(node().data.content).toBe('修改后内容')
    expect(graph.setNodes).not.toHaveBeenCalled()
  })

  it('preserves new live fields arriving during the accepted incremental send', () => {
    const f = fixture(() => {
      f.node().data.collaborator = '同步时的新字段'
      f.nodes.value.push({ id: 'peer-new', type: 'note', data: { content: '新节点' } })
      return true
    })
    f.undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    f.undo.undoCanvas()
    expect(f.node().data.collaborator).toBe('同步时的新字段')
    expect(f.nodes.value.find(node => node.id === 'peer-new')).toBeDefined()
    expect(f.node().data.content).toBe('旧内容')
  })

  it('normalizes an absent old text field to empty text and can redo it', () => {
    const { undo, node } = fixture()
    undo.recordNodeData('text-1', {}, { title: '修改后标题' })
    undo.undoCanvas()
    expect(node().data.title).toBe('')
    undo.redoCanvas()
    expect(node().data.title).toBe('修改后标题')
  })

  it('strips fields outside title/content even when a raw union command is recorded', () => {
    const { undo, node, safeSendCanvasCollabEvent } = fixture()
    undo.record({ type: 'node.data', nodeId: 'text-1', before: { content: '旧内容', isLoading: true }, after: { content: '修改后内容', isLoading: false, token: 'secret' } } as unknown as CanvasUndoCommand)
    expect(undo.undoPast.value[0].commands[0]).toEqual({ type: 'node.data', nodeId: 'text-1', before: { content: '旧内容' }, after: { content: '修改后内容' } })
    undo.undoCanvas()
    expect(node().data).not.toHaveProperty('isLoading')
    expect(JSON.stringify(safeSendCanvasCollabEvent.mock.calls)).not.toContain('secret')
  })

  it('drops unchanged, invalid and unauthorized-only data commands', () => {
    const { undo } = fixture()
    undo.recordNodeData('text-1', { title: 'same' }, { title: 'same' })
    undo.record({ type: 'node.data', nodeId: 'text-1', before: { content: {} }, after: { content: 'next' } } as unknown as CanvasUndoCommand)
    undo.record({ type: 'node.data', nodeId: 'text-1', before: { isLoading: true }, after: { isLoading: false } } as unknown as CanvasUndoCommand)
    expect(undo.undoPast.value).toHaveLength(0)
  })

  it('does not record busy text nodes or apply a command after generation starts', () => {
    const { undo, node, safeSendCanvasCollabEvent } = fixture()
    node().data.isLoading = true
    undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    expect(undo.undoPast.value).toHaveLength(0)
    node().data.isLoading = false
    undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    node().data.isLoading = true
    undo.undoCanvas()
    expect(safeSendCanvasCollabEvent).not.toHaveBeenCalled()
    expect(node().data.content).toBe('修改后内容')
  })

  it('does not recreate a deleted node from a data command', () => {
    const { undo, nodes, graph, safeSendCanvasCollabEvent } = fixture()
    undo.recordNodeData('text-1', { content: '旧内容' }, { content: '修改后内容' })
    nodes.value = nodes.value.filter(node => node.id !== 'text-1')
    undo.undoCanvas()
    expect(graph.addNodes).not.toHaveBeenCalled()
    expect(safeSendCanvasCollabEvent).not.toHaveBeenCalled()
  })

  it('preserves the order of successive data commands when undoing and redoing a batch', () => {
    const { undo, node } = fixture()
    undo.record([
      { type: 'node.data', nodeId: 'text-1', before: { content: '旧内容' }, after: { content: '中间内容' } },
      { type: 'node.data', nodeId: 'text-1', before: { content: '中间内容' }, after: { content: '修改后内容' } },
    ])
    undo.undoCanvas()
    expect(node().data.content).toBe('旧内容')
    undo.redoCanvas()
    expect(node().data.content).toBe('修改后内容')
  })

  it('only transfers completed commands to redo for a partially skipped batch', () => {
    const { undo, nodes, node, afterApply } = fixture()
    undo.record([
      { type: 'node.data', nodeId: 'text-1', before: { content: '旧内容' }, after: { content: '修改后内容' } },
      { type: 'node.data', nodeId: 'image-1', before: { title: '旧图' }, after: { title: '原图' } },
    ])
    node().data.content = '协作者更新'
    undo.undoCanvas()
    expect(nodes.value[1].data.title).toBe('旧图')
    expect(undo.undoFuture.value[0].commands).toHaveLength(1)
    expect(undo.undoPast.value[0].commands).toHaveLength(1)
    expect(afterApply).toHaveBeenLastCalledWith('undo-undo', ['image-1'])
    undo.redoCanvas()
    expect(nodes.value[1].data.title).toBe('原图')
    expect(node().data.content).toBe('协作者更新')
  })
})

describe('existing structural undo remains incremental', () => {
  it('does not move a node locally when Yjs rejects the move', () => {
    const { undo, node, graph, safeSendCanvasCollabEvent } = fixture(false)
    undo.recordNodeMove('text-1', { x: 0, y: 0 }, { x: 10, y: 20 })
    undo.undoCanvas()
    expect(node().position).toEqual({ x: 10, y: 20 })
    expect(graph.setNodes).not.toHaveBeenCalled()
    expect(safeSendCanvasCollabEvent).toHaveBeenCalledWith('node_move', { id: 'text-1', x: 0, y: 0, immediate: true })
  })

  it('keeps moving, adding, removing and their redo paths functional', () => {
    const { undo, nodes, node } = fixture()
    undo.recordNodeMove('text-1', { x: 0, y: 0 }, { x: 10, y: 20 })
    undo.undoCanvas()
    expect(node().position).toEqual({ x: 0, y: 0 })
    undo.redoCanvas()
    expect(node().position).toEqual({ x: 10, y: 20 })
    const added = { id: 'new-node', type: 'note', data: { content: '新便签' } }
    nodes.value.push(added)
    undo.recordNodeAdd(added)
    undo.undoCanvas()
    expect(nodes.value.find(node => node.id === 'new-node')).toBeUndefined()
    undo.redoCanvas()
    expect(nodes.value.find(node => node.id === 'new-node')).toBeDefined()
    nodes.value = nodes.value.filter(node => node.id !== 'new-node')
    undo.recordNodeRemove(added)
    undo.undoCanvas()
    expect(nodes.value.find(node => node.id === 'new-node')).toBeDefined()
    undo.redoCanvas()
    expect(nodes.value.find(node => node.id === 'new-node')).toBeUndefined()
  })
})
