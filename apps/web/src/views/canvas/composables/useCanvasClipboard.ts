import { ref, type Ref } from 'vue'
import type { Edge, Node } from '@vue-flow/core'
import { alignImageFilenameWithBlob } from '../utils/downloadMedia'
import { t } from '@/locales'
import { uploadFileDirect as uploadFile } from '@/api/directUpload'

type ClipboardDeps = {
  nodes: Ref<Node[]>
  edges: Ref<Edge[]>
  getSelectedNodes: () => any[]
  findNode: (id: string) => any
  project: (p: { x: number; y: number }) => { x: number; y: number }
  lastPoint: Ref<{ x: number; y: number } | null>
  nodeMenuPos: Ref<{ x: number; y: number }>
  updateNodeInternals: (ids: string[]) => void
  addNodes: (nodes: Node[]) => void
  addEdges: (edges: Edge[]) => void
  safeSendCanvasCollabEvent: (type: string, payload: any) => boolean
  canPersistStructuralOps?: () => boolean
  warnStructuralPersistenceNotReady?: (action: string) => void
  pushHistory: () => void
  recordNodeAdd?: (node: any) => void
  recordEdgeAdd?: (edge: any) => void
  recordUndoCommands?: (commands: any[]) => void
  createNodeAt: (type: 'text' | 'image' | 'video' | 'music' | 'note' | 'comment', data: any, opts?: any) => string
  cleanUrl: (u: any) => string
}

export function useCanvasClipboard(deps: ClipboardDeps) {
  const nodeClipboard = ref<any | null>(null)

  function ensureStructuralPersistenceReady(action: string) {
    if (!deps.canPersistStructuralOps) return true
    const ready = !!deps.canPersistStructuralOps()
    if (!ready) {
      try { deps.warnStructuralPersistenceNotReady?.(action) } catch { }
    }
    return ready
  }

  function sendStructuralEvent(type: 'node_add' | 'edge_add', payload: any, action: string) {
    let accepted = false
    try { accepted = !!deps.safeSendCanvasCollabEvent(type, payload) } catch { accepted = false }
    if (!accepted) {
      try { deps.warnStructuralPersistenceNotReady?.(action) } catch { }
    }
    return accepted
  }

  function getSelectedNodesForOps() {
    const selected = deps.getSelectedNodes() || []
    if (selected.length) return selected
    return (deps.nodes.value as any[]).filter((n: any) => !!(n as any)?.selected)
  }

  function getGroupMemberIds(node: any) {
    return Array.isArray((node as any)?.data?.members)
      ? (node as any).data.members.map((m: any) => String(m || '')).filter((v: string) => !!v)
      : []
  }

  function getClipboardCandidateNodes(inputNodes?: any[]) {
    const selected = Array.isArray(inputNodes) ? inputNodes : getSelectedNodesForOps()
    const seen = new Set<string>()
    const result: any[] = []
    const pushNode = (node: any) => {
      const id = String(node?.id || '')
      if (!id || seen.has(id)) return
      seen.add(id)
      result.push(node)
    }

    for (const node of selected) {
      if (String((node as any)?.type || '') !== 'group') continue
      pushNode(node)
      for (const memberId of getGroupMemberIds(node)) {
        const memberNode = deps.findNode(memberId)
        if (memberNode) pushNode(memberNode)
      }
    }
    for (const node of selected) {
      if (String((node as any)?.type || '') === 'group') continue
      pushNode(node)
    }

    return result
  }

  function sanitizeClipboardData(data: any) {
    const cloned = JSON.parse(JSON.stringify(data || {}))
    try { if (cloned?.ui) delete cloned.ui } catch { }
    try {
      if (cloned) {
        cloned.isLoading = false
        cloned.uploading = false
        if ('progress' in cloned) delete (cloned as any).progress
        for (const key of [
          '_pendingResume',
          'currentGenerationType',
          'currentGenerationRunId',
          'currentGenerationUpdatedAt',
          'videoGenRunId',
          'imgTaskId',
          'imgDbId',
        ]) {
          if (key in cloned) delete (cloned as any)[key]
        }
      }
    } catch { }
    return cloned
  }

  function buildSelectionClipboardPayload(inputNodes?: any[]) {
    const candidateNodes = getClipboardCandidateNodes(inputNodes)
    if (!candidateNodes.length) return null
    const ids = candidateNodes.map((n: any) => String((n as any)?.id || '')).filter(Boolean)
    const idSet = new Set(ids)
    const minX = Math.min(...candidateNodes.map((n: any) => Number((n as any)?.position?.x || 0)))
    const minY = Math.min(...candidateNodes.map((n: any) => Number((n as any)?.position?.y || 0)))
    const nodesPayload = candidateNodes.map((n: any) => {
      const data = sanitizeClipboardData((n as any)?.data || {})
      return {
        originalId: String((n as any)?.id || ''),
        type: (n as any)?.type,
        style: (n as any)?.style || {},
        data,
        offset: {
          x: Number((n as any)?.position?.x || 0) - minX,
          y: Number((n as any)?.position?.y || 0) - minY,
        },
      }
    })
    const edgesPayload = (deps.edges.value as any[])
      .filter((e: any) => idSet.has(String((e as any)?.source || '')) && idSet.has(String((e as any)?.target || '')))
      .map((e: any) => {
        const obj: any = JSON.parse(JSON.stringify(e || {}))
        obj.source = String((e as any)?.source || '')
        obj.target = String((e as any)?.target || '')
        return obj
      })
    return { payload: { nodes: nodesPayload, edges: edgesPayload }, count: candidateNodes.length }
  }

  function copyNode(id: string) {
    const node = deps.findNode(id)
    if (!node) return
    const base: any = node as any
    if (String(base?.type || '') === 'group') {
      const built = buildSelectionClipboardPayload([base])
      if (!built) return
      nodeClipboard.value = built.payload
      try { navigator.clipboard?.writeText(JSON.stringify(built.payload)) } catch { }
      return
    }
    const data = sanitizeClipboardData(base.data || {})
    const payload: any = { type: base.type, data, style: base.style }
    nodeClipboard.value = payload
    try { navigator.clipboard?.writeText(JSON.stringify(payload)) } catch { }
  }

  function copySelection() {
    const built = buildSelectionClipboardPayload()
    if (!built) return 0
    nodeClipboard.value = built.payload
    try { navigator.clipboard?.writeText(JSON.stringify(built.payload)) } catch { }
    return built.count
  }

  function copySelectionWithToast(ms?: { success: (msg: string) => void }) {
    const copied = copySelection()
    if (!copied) return
    try { ms?.success?.(t('canvas.multiSelectToolbar.copied', { count: copied })) } catch { }
  }

  /** 从提示词文本生成安全的文件名（去除特殊字符、截断、拼接扩展名） */
  function sanitizePromptForFilename(prompt: string, ext: string): string {
    if (!prompt) return ''
    // 去除换行、多余空白、文件系统不安全的字符
    let name = prompt.replace(/[\r\n]+/g, ' ').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim()
    // 截取前 50 个字符，避免文件名过长
    if (name.length > 50) name = name.slice(0, 50).trimEnd()
    if (!name) return ''
    // 拼接扩展名
    const dotExt = ext.startsWith('.') ? ext : `.${ext}`
    return `${name}${dotExt}`
  }

  /** 从 URL 中提取扩展名 */
  function getExtFromUrl(src: string, fallbackExt: string): string {
    try {
      const pathname = new URL(src).pathname
      const lastPart = pathname.split('/').filter(Boolean).pop() || ''
      const dotIdx = lastPart.lastIndexOf('.')
      if (dotIdx >= 0) return lastPart.slice(dotIdx)
    } catch {}
    return `.${fallbackExt}`
  }

  function getNodeDownloadMeta(node: any) {
    const type = String(node?.type || '')
    if (type !== 'image' && type !== 'video') return null
    const data = (node as any)?.data || {}
    const src = String(data?.content || '').trim()
    if (!src) return null
    const isObj = !!data?.isObjectUrl

    // 优先从生成信息中提取 prompt 作为文件名
    const promptText = type === 'video'
      ? String(data?.videoGenInfo?.prompt || '').trim()
      : String(data?.imgGenInfo?.prompt || '').trim()
    const fallbackExt = type === 'video' ? 'mp4' : 'png'
    if (promptText) {
      const ext = isObj ? `.${fallbackExt}` : getExtFromUrl(src, fallbackExt)
      const name = sanitizePromptForFilename(promptText, ext)
      if (name) return { src, name, isObj, type }
    }

    // 回退逻辑：原有的基于 URL / title 命名
    let name = ''
    if (isObj) {
      const title = String(data?.title || '').trim()
      name = title || `${type}-${Date.now()}`
    } else {
      try {
        const u = new URL(src)
        const raw = u.pathname.split('/').filter(Boolean).pop() || ''
        const decoded = decodeURIComponent(raw || '') || ''
        if (type === 'video') {
          const lower = decoded.toLowerCase()
          const mp4Idx = lower.indexOf('.mp4')
          name = mp4Idx >= 0 ? decoded.slice(0, mp4Idx + 4) : decoded
        } else {
          name = decoded
        }
      } catch { name = '' }
    }
    if (!name) name = `${type}-${Date.now()}`
    return { src, name, isObj, type }
  }

  function getDownloadCandidateNodes() {
    const selected = getSelectedNodesForOps()
    const seen = new Set<string>()
    const result: any[] = []
    const pushNode = (node: any) => {
      const id = String(node?.id || '')
      if (!id || seen.has(id)) return
      seen.add(id)
      result.push(node)
    }

    for (const node of selected) {
      const type = String((node as any)?.type || '')
      if (type !== 'group') {
        pushNode(node)
        continue
      }

      const members = Array.isArray((node as any)?.data?.members)
        ? (node as any).data.members.map((m: any) => String(m || '')).filter((v: string) => !!v)
        : []
      for (const memberId of members) {
        const memberNode = deps.findNode(memberId)
        if (memberNode) pushNode(memberNode)
      }
    }

    return result
  }

  function getUniqueDownloadName(name: string, used: Set<string>) {
    if (!used.has(name)) { used.add(name); return name }
    const idx = name.lastIndexOf('.')
    const base = idx > 0 ? name.slice(0, idx) : name
    const ext = idx > 0 ? name.slice(idx) : ''
    let i = 2
    let next = `${base}-${i}${ext}`
    while (used.has(next)) { i += 1; next = `${base}-${i}${ext}` }
    used.add(next)
    return next
  }

  async function downloadByUrl(src: string, name: string, isObj: boolean, type: string) {
    const a = document.createElement('a')
    a.download = name
    try {
      const r = await fetch(src)
      if (!r.ok) { a.href = src; a.target = '_blank'; document.body.appendChild(a); a.click(); document.body.removeChild(a); return }
      const b = await r.blob()
      const downloadName = type === 'image' ? await alignImageFilenameWithBlob(name, b) : name
      const url = URL.createObjectURL(b)
      a.href = url
      a.download = downloadName
      a.click()
      setTimeout(() => { try { URL.revokeObjectURL(url) } catch { } }, 1000)
    } catch {
      a.href = src
      if (!isObj) a.target = '_blank'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }

  function getDownloadableSelectedCount() {
    const selected = getDownloadCandidateNodes()
    let count = 0
    for (const n of selected) {
      if (getNodeDownloadMeta(n)) count += 1
    }
    return count
  }

  async function batchDownloadSelectedNodes(ms?: { success: (msg: string) => void; warning: (msg: string) => void }) {
    const selectedNodes: any[] = getDownloadCandidateNodes()
    if (!selectedNodes.length) return
    const metas = selectedNodes.map((n) => getNodeDownloadMeta(n)).filter(Boolean) as Array<{ src: string; name: string; isObj: boolean; type: string }>
    if (!metas.length) { try { ms?.warning?.(t('canvas.multiSelectToolbar.noDownloadable')) } catch { }; return }
    try { ms?.success?.(t('canvas.multiSelectToolbar.downloading', { count: metas.length })) } catch { }
    const usedNames = new Set<string>()
    for (const meta of metas) {
      const name = getUniqueDownloadName(meta.name, usedNames)
      await downloadByUrl(meta.src, name, meta.isObj, meta.type)
    }
  }

  async function pasteSelectionFromPayload(obj: any, screen: { x: number; y: number }) {
    if (!ensureStructuralPersistenceReady('paste')) return
    const pos = deps.project({ x: screen.x, y: screen.y })
    const ts = Date.now()
    const idMap: Record<string, string> = {}
    const createdIds: string[] = []
    const rawNodes = Array.isArray(obj.nodes) ? obj.nodes : []
    const newNodes: any[] = []
    for (let i = 0; i < rawNodes.length; i++) {
      const it = rawNodes[i]
      const newId = String(ts + i)
      idMap[String(it.originalId || '')] = newId
    }
    for (let i = 0; i < rawNodes.length; i++) {
      const it = rawNodes[i]
      const newId = idMap[String(it.originalId || '')] || String(ts + i)
      const data = sanitizeClipboardData(it.data || {})
      if (String(it.type || '') === 'group' && Array.isArray(data?.members)) {
        const mapped = (data.members as any[])
          .map((m: any) => idMap[String(m || '')] || null)
          .filter((v: any) => !!v)
        data.members = mapped
      }
      const newNode: any = {
        id: newId,
        type: it.type,
        position: { x: pos.x + Number((it.offset || {}).x || 0), y: pos.y + Number((it.offset || {}).y || 0) },
        style: it.style || {},
        data,
      }
      if (!sendStructuralEvent('node_add', { id: newId, node: newNode }, 'paste')) return
      newNodes.push(newNode)
      createdIds.push(newId)
    }
    const newEdges: any[] = []
    for (let j = 0; j < (obj.edges || []).length; j++) {
      const e = obj.edges[j]
      const src = idMap[String(e.source || '')]
      const tgt = idMap[String(e.target || '')]
      if (!src || !tgt) continue
      const eid = `e-${src}-${tgt}-${ts}-${j}`
      const ne: any = { ...e, id: eid, source: src, target: tgt }
      newEdges.push(ne)
    }
    for (const e of newEdges as any[]) {
      if (!sendStructuralEvent('edge_add', { edge: e }, 'paste')) return
    }
    if (newNodes.length) {
      deps.addNodes(newNodes as any[])
      try { deps.updateNodeInternals(createdIds) } catch { }
    }
    if (newEdges.length) {
      deps.addEdges(newEdges as any[])
    }
    try {
      deps.recordUndoCommands?.([
        ...rawNodes.map((_: any, i: number) => {
          const newId = idMap[String(rawNodes[i]?.originalId || '')] || String(ts + i)
          return { type: 'node.add', node: (deps.nodes.value as any[]).find((n: any) => String(n?.id || '') === newId) }
        }).filter((cmd: any) => !!cmd.node),
        ...newEdges.map((edge: any) => ({ type: 'edge.add', edge })),
      ])
    } catch { }
    deps.pushHistory()
  }

  async function readClipboardPayload() {
    try {
      const txt = await navigator.clipboard?.readText?.()
      if (txt) {
        const obj = JSON.parse(txt)
        if (obj && (obj.type || Array.isArray(obj.nodes))) return obj
      }
    } catch { }
    return nodeClipboard.value
  }

  async function pasteNode() {
    if (!ensureStructuralPersistenceReady('paste')) return
    const payload = await readClipboardPayload()
    if (!payload) return
    const screen = deps.nodeMenuPos.value
    if (Array.isArray(payload?.nodes)) {
      await pasteSelectionFromPayload(payload, screen)
      return
    }
    const pos = deps.project({ x: screen.x, y: screen.y })
    const newId = String(Date.now())
    const isImg = String(payload.type) === 'image'
    const isVid = String(payload.type) === 'video'
    const newNode: any = {
      id: newId,
      type: payload.type,
      position: { x: pos.x, y: pos.y },
      style: payload.style || ((isImg || isVid) ? { width: '240px' } : { width: '240px', height: '240px' }),
      data: sanitizeClipboardData(payload.data || {}),
    }
    if (!sendStructuralEvent('node_add', { id: newId, node: newNode }, 'paste')) return
    deps.addNodes([newNode])
    try { deps.recordNodeAdd?.(newNode) } catch { }
    deps.pushHistory()
  }

  function duplicateNode(id: string) {
    if (!ensureStructuralPersistenceReady('duplicate')) return
    const node = deps.findNode(id)
    if (!node) return
    const base = node as any
    // 方案A：优化ID生成，加入随机后缀避免碰撞
    const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const offset = 24
    const newNode: any = {
      id: newId,
      type: base.type,
      position: { x: base.position.x + offset, y: base.position.y + offset },
      style: base.style || { width: '360px' },
      data: sanitizeClipboardData(base.data || {}),
    }
    const incoming = deps.edges.value.filter((e: any) => String((e as any).target || '') === String(id))
    const ts = Date.now()
    const newEdges: Edge[] = [] as any
    for (let j = 0; j < incoming.length; j++) {
      const e: any = incoming[j]
      const ne: any = { ...e, id: `e-${String((e as any).source || '')}-${newId}-${ts}-${j}`, target: newId }
      newEdges.push(ne)
    }
    if (!sendStructuralEvent('node_add', { id: newId, node: newNode }, 'duplicate')) return
    for (const e of newEdges as any[]) {
      if (!sendStructuralEvent('edge_add', { edge: e }, 'duplicate')) return
    }
    deps.addNodes([newNode])
    if (newEdges.length) {
      deps.addEdges(newEdges as any[])
    }
    try {
      deps.recordUndoCommands?.([
        { type: 'node.add', node: newNode },
        ...newEdges.map((edge: any) => ({ type: 'edge.add', edge })),
      ])
    } catch { }
    deps.pushHistory()
  }

  async function handlePaste(e: ClipboardEvent) {
    try {
      const target = e.target as HTMLElement | null
      const active = document.activeElement as HTMLElement | null
      const el = target || active
      if (el) {
        const tag = String(el.tagName || '').toUpperCase()
        const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || !!(el as any).isContentEditable || !!el.closest('[contenteditable="true"]') || !!el.closest('.n-input') || !!el.closest('.n-input-wrapper')
        if (isEditable) return
      }
    } catch { }
    const items = e.clipboardData?.items
    if (items && items.length) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.kind === 'file') {
          const file = item.getAsFile()
          if (!file) continue
          if (file.type.startsWith('image/')) {
            let serverUrl = ''
            try {
              const rsp: any = await uploadFile(file)
              serverUrl = (
                rsp?.data?.url || rsp?.data?.download_url || rsp?.data?.ossUrl ||
                rsp?.url || rsp?.download_url || rsp?.ossUrl ||
                rsp?.data?.data?.url || rsp?.data?.data?.download_url || rsp?.data?.data?.ossUrl ||
                ''
              )
              if (!serverUrl && typeof rsp?.data === 'string') serverUrl = deps.cleanUrl(rsp.data)
            } catch { }
            if (serverUrl) {
              deps.createNodeAt('image', { title: file.name, content: serverUrl })
            } else {
              const url = URL.createObjectURL(file)
              deps.createNodeAt('image', { title: file.name, content: url })
            }
            return
          }
          if (file.type.startsWith('video/')) {
            const url = URL.createObjectURL(file)
            deps.createNodeAt('video', { title: file.name, content: url })
            return
          }
        }
      }
    }
    const text = e.clipboardData?.getData('text/plain')?.trim()
    if (text) {
      try {
        const obj = JSON.parse(text)
        if (obj && obj.type && obj.data) {
          if (!ensureStructuralPersistenceReady('paste')) return
          const screen = deps.lastPoint.value || { x: window.innerWidth / 2, y: window.innerHeight / 2 }
          const node: any = {
            id: String(Date.now()),
            type: obj.type,
            position: deps.project({ x: screen.x, y: screen.y }),
            style: obj.style || ((obj.type === 'image' || obj.type === 'video' || obj.type === 'music') ? { width: '240px' } : { width: '240px', height: '240px' }),
            data: sanitizeClipboardData(obj.data || {}),
          }
          if (!sendStructuralEvent('node_add', { id: node.id, node }, 'paste')) return
          deps.addNodes([node])
          try { deps.recordNodeAdd?.(node) } catch { }
          try { deps.updateNodeInternals([node.id]) } catch { }
          deps.pushHistory()
          return
        } else if (obj && Array.isArray(obj.nodes)) {
          const screen = deps.lastPoint.value || { x: window.innerWidth / 2, y: window.innerHeight / 2 }
          await pasteSelectionFromPayload(obj, screen)
          return
        }
      } catch { }
      const isImg = /(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|svg))$/i.test(text)
      const isVid = /(https?:\/\/.*\.(?:mp4|webm|ogg))$/i.test(text)
      if (isImg) {
        deps.createNodeAt('image', { title: t('canvas.leftToolbar.pasteImage'), content: text })
      } else if (isVid) {
        deps.createNodeAt('video', { title: t('canvas.leftToolbar.pasteVideo'), content: text })
      } else {
        deps.createNodeAt('text', { title: t('canvas.leftToolbar.pasteText'), content: text })
      }
    }
  }

  return {
    getSelectedNodesForOps,
    copyNode,
    copySelection,
    copySelectionWithToast,
    getDownloadableSelectedCount,
    batchDownloadSelectedNodes,
    pasteSelectionFromPayload,
    pasteNode,
    duplicateNode,
    handlePaste,
  }
}
