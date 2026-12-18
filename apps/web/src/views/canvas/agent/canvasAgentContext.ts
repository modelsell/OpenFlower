import type { CanvasAgentContext } from '@/api/canvasAgent'
import { isCanvasAgentNodeBusy, type CanvasAgentNode } from './canvasAgentCommands'

type Node = CanvasAgentNode & { selected?: boolean }
type Edge = { id: string; source: string; target: string }

export function canvasAgentNodeFingerprint(node: Node) {
  const data = node.data || {}
  return JSON.stringify({ type: node.type, position: node.position, title: data.title, content: data.content, llmInfo: data.llmInfo, imgGenInfo: data.imgGenInfo, videoGenInfo: data.videoGenInfo, musicGenInfo: data.musicGenInfo })
}

/** Only model-relevant fields leave the canvas; callbacks, private metadata and credentials are excluded. */
export function buildCanvasAgentContext(nodes: Node[], edges: Edge[]): CanvasAgentContext {
  const selected = nodes.filter(node => node.selected)
  const selectedIds = new Set(selected.map(node => node.id))
  const upstream = new Set(edges.filter(edge => selectedIds.has(edge.target)).map(edge => edge.source))
  const ordered = [...nodes].sort((a, b) => (selectedIds.has(b.id) ? 2 : upstream.has(b.id) ? 1 : 0) - (selectedIds.has(a.id) ? 2 : upstream.has(a.id) ? 1 : 0))
  let budget = 48_000
  let truncated = ordered.length > 120
  const snapshot = ordered.slice(0, 120).map(node => {
    const data = node.data || {}
    const info = (node.type === 'image' ? data.imgGenInfo : node.type === 'video' ? data.videoGenInfo : node.type === 'music' ? data.musicGenInfo : data.llmInfo) as Record<string, unknown> | undefined
    const value = data.content || (node.type === 'music' ? info?.musicUrl || (Array.isArray(info?.musicUrls) ? info.musicUrls[0] : '') : '')
    const original = typeof value === 'string' ? value : ''
    let content = original
    if (['image', 'video', 'music'].includes(node.type || '')) {
      try {
        const url = new URL(content)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) content = ''
      } catch { content = '' }
    }
    const limit = Math.min(budget, selectedIds.has(node.id) ? 4000 : 1600)
    if (content.length > limit) truncated = true
    content = ['image', 'video', 'music'].includes(node.type || '') && content.length > limit ? '' : content.slice(0, limit)
    budget -= content.length
    return {
      id: node.id, type: node.type || 'unknown', title: String(data.title || '').slice(0, 200), content,
      position: node.position ? { x: node.position.x, y: node.position.y } : undefined,
      model: String(info?.model || info?.mode || '').slice(0, 128),
      status: data.error ? 'failed' : isCanvasAgentNodeBusy(node) ? 'running' : original ? 'completed' : 'empty',
    }
  })
  const ids = new Set(snapshot.map(node => node.id))
  const connectedEdges = edges.filter(edge => ids.has(edge.source) && ids.has(edge.target))
  if (connectedEdges.length > 240) truncated = true
  const context: CanvasAgentContext = {
    nodes: snapshot,
    edges: connectedEdges.slice(0, 240).map(edge => ({ id: edge.id, source: edge.source, target: edge.target })),
    selectedNodeIds: selected.map(node => node.id).filter(id => ids.has(id)),
    totalNodes: nodes.length, totalEdges: edges.length, truncated,
  }
  // JSON escaping and graph metadata also count towards the server's 100k request limit.
  // Reserve space for the current prompt and bounded conversation history.
  for (let index = context.nodes.length - 1; JSON.stringify(context).length > 60_000 && index >= 0; index--) {
    context.nodes[index].content = ''
    context.truncated = true
  }
  while (JSON.stringify(context).length > 60_000 && context.nodes.length) {
    const removed = context.nodes.pop()!
    context.edges = context.edges.filter(edge => edge.source !== removed.id && edge.target !== removed.id)
    context.selectedNodeIds = context.selectedNodeIds.filter(id => id !== removed.id)
    context.truncated = true
  }
  return context
}
