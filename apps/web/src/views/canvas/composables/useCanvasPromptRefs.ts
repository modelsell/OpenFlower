import { ref, type Ref } from 'vue'
import type { Edge } from '@vue-flow/core'

// 辅助函数：移除 HTML 标签，提取纯文本
export function stripHtml(html: string): string {
  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div')
    tmp.innerHTML = html
    return tmp.textContent || tmp.innerText || ''
  }
  // 后备方案：使用正则表达式
  return html.replace(/<[^>]*>/g, '')
}

export function useCanvasPromptRefs(deps: {
  edges: Ref<Edge[]>
  findNode: (id: string) => any
  updateNodeData: (id: string, data: any) => void
  safeSendCanvasCollabEvent: (type: string, payload: any) => void
  t: (key: string, args?: Record<string, any>) => string
  llmActiveNodeId: Ref<string | null>
  imgActiveNodeId: Ref<string | null>
  videoActiveNodeId: Ref<string | null>
  llmPrompt: Ref<string>
  imgPrompt: Ref<string>
  videoPrompt: Ref<string>
}) {
  const textRefDragIndex = ref<number | null>(null)

  function getConnectedTextSources(targetId: string): Array<{ id: string; label: string; content: string }> {
    const list: Array<{ id: string; label: string; content: string }> = []
    for (const e of (deps.edges.value as any[])) {
      if (String(e?.target || '') !== String(targetId)) continue
      const src = deps.findNode(e.source as string) as any
      if (!src || String(src?.type || '') !== 'text') continue
      const data: any = (src as any)?.data || {}
      const id = String((src as any)?.id || e.source || '')
      const title = String(data?.title || '').trim()
      const label = title || `${deps.t('canvas.nodes.text')}#${id.slice(-4)}`
      const rawContent = String(data?.content || '').trim()
      const content = stripHtml(rawContent)
      list.push({ id, label, content })
    }
    return list
  }

  function getPromptRefOrder(targetId: string, ids: string[]): string[] {
    const node = deps.findNode(targetId) as any
    const raw = Array.isArray(node?.data?.promptRefs) ? node.data.promptRefs.map((x: any) => String(x)) : []
    const filtered = raw.filter((id: string) => ids.includes(id))
    const rest = ids.filter((id) => !filtered.includes(id))
    return [...filtered, ...rest]
  }

  function setPromptForTarget(targetId: string, prompt: string, order: string[]) {
    const node = deps.findNode(targetId) as any
    if (!node) return
    const type = String(node?.type || '')
    const basePatch: any = { promptRefs: (order.length > 1 ? order : []) }
    if (type === 'text') {
      const prev: any = node?.data?.llmInfo || {}
      const patch = { ...basePatch, llmInfo: { ...prev, prompt, time: Date.now() } }
      deps.updateNodeData(targetId, patch as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id: targetId, patch: { data: patch } }) } catch { }
      if (deps.llmActiveNodeId.value === targetId) deps.llmPrompt.value = prompt
    } else if (type === 'image') {
      const prev: any = node?.data?.imgGenInfo || {}
      const patch = { ...basePatch, imgGenInfo: { ...prev, prompt, time: Date.now() } }
      deps.updateNodeData(targetId, patch as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id: targetId, patch: { data: patch } }) } catch { }
      if (deps.imgActiveNodeId.value === targetId) deps.imgPrompt.value = prompt
    } else if (type === 'video') {
      const prev: any = node?.data?.videoGenInfo || {}
      const patch = { ...basePatch, videoGenInfo: { ...prev, prompt, time: Date.now() } }
      deps.updateNodeData(targetId, patch as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id: targetId, patch: { data: patch } }) } catch { }
      if (deps.videoActiveNodeId.value === targetId) deps.videoPrompt.value = prompt
    } else {
      deps.updateNodeData(targetId, basePatch as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id: targetId, patch: { data: basePatch } }) } catch { }
    }
  }

  function applyMergedPromptToTarget(targetId: string) {
    const node = deps.findNode(targetId) as any
    if (!node) return
    const type = String(node?.type || '')
    if (!['text', 'image', 'video'].includes(type)) return
    // if (type === 'video' && String(node?.data?.videoGenInfo?.mode || '') === 'wan2.6') return
    const sources = getConnectedTextSources(targetId)
    if (!sources.length) return
    const ids = sources.map((s) => s.id)
    const order = getPromptRefOrder(targetId, ids)
    const ordered = order.map((id) => sources.find((s) => s.id === id)).filter(Boolean) as Array<{ id: string; label: string; content: string }>
    const baseMerged = ordered.map((s) => String(s.content || '').trim()).filter((v) => v).join(' ')
    if (sources.length > 1) {
      setPromptForTarget(targetId, baseMerged, order)
      return
    }
    let currentPrompt = ''
    if (type === 'text') currentPrompt = String((node?.data as any)?.llmInfo?.prompt || '')
    else if (type === 'image') currentPrompt = String((node?.data as any)?.imgGenInfo?.prompt || '')
    else if (type === 'video') currentPrompt = String((node?.data as any)?.videoGenInfo?.prompt || '')
    let extra = ''
    if (!baseMerged) extra = currentPrompt.trim()
    else if (currentPrompt.startsWith(baseMerged)) extra = currentPrompt.slice(baseMerged.length).trimStart()
    else extra = currentPrompt.trim()
    const prompt = [baseMerged, extra].filter((v) => v).join(' ')
    setPromptForTarget(targetId, prompt, order)
  }

  function updatePromptOrder(targetId: string, order: string[]) {
    if (!targetId) return
    const node = deps.findNode(targetId) as any
    if (!node) return
    const sources = getConnectedTextSources(targetId)
    const orderedOld = getPromptRefOrder(targetId, sources.map((s) => s.id))
    const oldMerged = orderedOld.map((id) => sources.find((s) => s.id === id)).filter(Boolean).map((s: any) => String(s.content || '').trim()).filter((v: string) => v).join(' ')
    const type = String(node?.type || '')
    let currentPrompt = ''
    if (type === 'text') currentPrompt = String((node?.data as any)?.llmInfo?.prompt || '')
    else if (type === 'image') currentPrompt = String((node?.data as any)?.imgGenInfo?.prompt || '')
    else if (type === 'video') currentPrompt = String((node?.data as any)?.videoGenInfo?.prompt || '')
    let extra = ''
    if (!oldMerged) extra = currentPrompt.trim()
    else if (currentPrompt.startsWith(oldMerged)) extra = currentPrompt.slice(oldMerged.length).trimStart()
    else extra = currentPrompt.trim()

    const newMerged = order.map((id) => sources.find((s) => s.id === id)).filter(Boolean).map((s: any) => String(s.content || '').trim()).filter((v: string) => v).join(' ')
    const prompt = [newMerged, extra].filter((v) => v).join(' ')
    setPromptForTarget(targetId, prompt, order)
  }

  function refreshDownstreamPrompts(textNodeId: string, prevContent?: string, _nextContent?: string) {
    const targets = (deps.edges.value as any[]).filter((e: any) => String(e?.source || '') === String(textNodeId)).map((e: any) => String(e?.target || ''))
    for (const tid of targets) {
      const node = deps.findNode(String(tid)) as any
      if (!node) continue
      const type = String(node?.type || '')
      if (!['text', 'image', 'video'].includes(type)) continue
      // if (type === 'video' && String((node as any)?.data?.videoGenInfo?.mode || '') === 'wan2.6') continue
      const sources = getConnectedTextSources(String(tid))
      if (!sources.length) continue
      const ids = sources.map((s) => s.id)
      const order = getPromptRefOrder(String(tid), ids)
      const ordered = order.map((id) => sources.find((s) => s.id === id)).filter(Boolean) as Array<{ id: string; label: string; content: string }>
      const newMerged = ordered.map((s) => String(s.content || '').trim()).filter((v) => v).join(' ')
      if (sources.length === 1) {
        setPromptForTarget(String(tid), newMerged, [])
        continue
      }
      setPromptForTarget(String(tid), newMerged, order)
      continue
      let currentPrompt = ''
      if (type === 'text') currentPrompt = String((node?.data as any)?.llmInfo?.prompt || '')
      else if (type === 'image') currentPrompt = String((node?.data as any)?.imgGenInfo?.prompt || '')
      else if (type === 'video') currentPrompt = String((node?.data as any)?.videoGenInfo?.prompt || '')
      let oldMerged = newMerged
      if (typeof prevContent === 'string') {
        oldMerged = order
          .map((id) => {
            const s = sources.find((x) => x.id === id)
            if (!s) return ''
            if (String(s.id) === String(textNodeId)) return String(prevContent || '').trim()
            return String(s.content || '').trim()
          })
          .filter((v) => v)
          .join(' ')
      }
      let extra = ''
      if (!oldMerged) extra = currentPrompt.trim()
      else if (currentPrompt.startsWith(oldMerged)) extra = currentPrompt.slice(oldMerged.length).trimStart()
      else extra = currentPrompt.trim()
      const prompt = [newMerged, extra].filter((v) => v).join(' ')
      setPromptForTarget(String(tid), prompt, order)
    }
  }

  function refreshAllMergedPromptsFromNodes(nodes: any[]) {
    for (const n of (nodes as any[])) {
      const id = String((n as any)?.id || '')
      if (!id) continue
      const type = String((n as any)?.type || '')
      if (!['text', 'image', 'video'].includes(type)) continue
      if (type === 'video' && String((n as any)?.data?.videoGenInfo?.mode || '') === 'wan2.6') continue
      if (getConnectedTextSources(id).length) applyMergedPromptToTarget(id)
    }
  }

  function getOrderedTextRefs(targetId: string): Array<{ id: string; label: string; content: string }> {
    if (!targetId) return []
    const sources = getConnectedTextSources(targetId)
    if (sources.length <= 1) return []
    const ids = sources.map((s) => s.id)
    const order = getPromptRefOrder(targetId, ids)
    return order
      .map((id) => sources.find((s) => s.id === id))
      .filter(Boolean)
      .map((s: any) => ({ id: s.id, label: s.label, content: s.content }))
  }

  function onTextRefDragStart(i: number) { textRefDragIndex.value = i }
  function onTextRefDrop(targetId: string | null, i: number) {
    if (!targetId) return
    const from = textRefDragIndex.value
    if (from === null || from === i) { textRefDragIndex.value = null; return }
    const list = getOrderedTextRefs(targetId).map((x) => x.id)
    if (!list.length) { textRefDragIndex.value = null; return }
    const [item] = list.splice(from, 1)
    list.splice(i, 0, item)
    textRefDragIndex.value = null
    updatePromptOrder(targetId, list)
  }

  return {
    textRefDragIndex,
    getConnectedTextSources,
    getPromptRefOrder,
    setPromptForTarget,
    applyMergedPromptToTarget,
    updatePromptOrder,
    refreshDownstreamPrompts,
    refreshAllMergedPromptsFromNodes,
    getOrderedTextRefs,
    onTextRefDragStart,
    onTextRefDrop,
  }
}
