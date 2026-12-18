import type { Ref } from 'vue'
import type { Edge, Node } from '@vue-flow/core'
import { uploadFileDirect } from '@/api/directUpload'
import ImgActionsApi from '@/api/imgActions'
import VideoEnhanceApi from '@/api/videoEnhance'
import { cleanUrl } from './utils/cleanUrl'
import { isLocalNetworkAbnormal } from './utils/network'
import { t } from '@/locales'

const uploadFile = uploadFileDirect

type UseCanvasAssetsOptions = {
  currentCanvasId: Ref<string | null>
  route: any
  nodes: Ref<Node[]>
  edges: Ref<Edge[]>
  updateNodeData: (id: string, patch: any) => void
  updateNodeInternals: (ids: string[]) => void
  findNode: (id: string) => any
  createNodeAt: (
    type: 'image' | 'video' | 'music',
    data: { title: string; content: string },
    opts?: { screenPos?: { x: number; y: number }; flowPos?: { x: number; y: number } },
  ) => string
  getNodeRect: (id: string) => Pick<DOMRect, 'left' | 'top' | 'width' | 'height'> | null
  screenToFlowCoordinate?: (pos: { x: number; y: number }) => { x: number; y: number }
  onConnect: (connection: any) => void
  propagateImageToConnectedImages: (id: string) => void
  runConnectedTextFromFileSource: (id: string, type: 'image' | 'video' | 'music') => void
  safeSendCanvasCollabEvent: (type: string, payload: any) => void
  commitNodeUpdate?: (id: string, data: any, options?: { reason?: string; warnOnFailure?: boolean }) => boolean
  toAccel: (url: string) => string
  ms: any
}

export async function readAudioDuration(file: File): Promise<number | undefined> {
  if (typeof URL === 'undefined' || typeof Audio === 'undefined') return undefined
  const objectUrl = URL.createObjectURL(file)
  try {
    const audio = new Audio()
    audio.preload = 'metadata'
    await new Promise<void>((resolve, reject) => {
      audio.onloadedmetadata = () => resolve()
      audio.onerror = () => reject(new Error('音频时长读取失败'))
      audio.src = objectUrl
    })
    const duration = Number(audio.duration)
    return Number.isFinite(duration) && duration > 0 ? duration : undefined
  } catch {
    return undefined
  } finally {
    try { URL.revokeObjectURL(objectUrl) } catch {}
  }
}

// 按音频 URL（公网直链）探测时长，纯前端、不写库；用于全能模式参考音频缺时长时回填
export async function readAudioDurationFromUrl(url: string): Promise<number | undefined> {
  const src = String(url || '').replace(/`/g, '').trim()
  if (!src || typeof Audio === 'undefined') return undefined
  try {
    const audio = new Audio()
    audio.preload = 'metadata'
    // 不设置 crossOrigin：仅读 metadata 不需要 CORS；设置反而会导致无 CORS 头的 CDN 探测失败
    await new Promise<void>((resolve, reject) => {
      audio.onloadedmetadata = () => resolve()
      audio.onerror = () => reject(new Error('音频时长读取失败'))
      audio.src = src
    })
    const duration = Number(audio.duration)
    return Number.isFinite(duration) && duration > 0 ? duration : undefined
  } catch {
    return undefined
  }
}

export function useCanvasAssets(options: UseCanvasAssetsOptions) {
  const segPollingTimers: Record<string, any> = {}
  const upscalePollingTimers: Record<string, any> = {}
  const videoHdPollingTimers: Record<string, any> = {}

  function cleanupPollingTimers() {
    try { for (const k in segPollingTimers) { clearInterval(segPollingTimers[k]); delete segPollingTimers[k] } } catch {}
    try { for (const k in upscalePollingTimers) { clearInterval(upscalePollingTimers[k]); delete upscalePollingTimers[k] } } catch {}
    try { for (const k in videoHdPollingTimers) { clearInterval(videoHdPollingTimers[k]); delete videoHdPollingTimers[k] } } catch {}
  }

  function isCurrentCanvas(canvasId: string) {
    return String(options.currentCanvasId.value || '') === String(canvasId || '')
  }

  function notifyUploadNotSaved() {
    try { options.ms.error('上传失败，未保存到画布') } catch {}
  }

  function extractStableUploadUrl(rsp: any) {
    let url = (
      rsp?.data?.url || rsp?.data?.download_url || rsp?.data?.ossUrl ||
      rsp?.url || rsp?.download_url || rsp?.ossUrl ||
      rsp?.data?.data?.url || rsp?.data?.data?.download_url || rsp?.data?.data?.ossUrl ||
      ''
    )
    if (!url && typeof rsp?.data === 'string') url = cleanUrl(rsp.data)
    url = String(url || '').trim()
    return /^https?:\/\//i.test(url) ? url : ''
  }

  function commitNodeData(id: string, data: any, reason: string) {
    if (options.commitNodeUpdate) return options.commitNodeUpdate(id, data, { reason })
    options.updateNodeData(id, data as any)
    try { options.safeSendCanvasCollabEvent('node_update', { id, patch: { data } }) } catch {}
    return true
  }

  async function onDrop(e: DragEvent) {
    const startedCanvasId = String(options.currentCanvasId.value || '')
    const files = Array.from(e.dataTransfer?.files || [])
    if (!files.length) return
    const { clientX, clientY } = e
    let offset = 0
    const offsetStep = 30
    for (const file of files) {
      const isImage = file.type.startsWith('image/')
      const isVideo = file.type.startsWith('video/')
      const isAudio = file.type.startsWith('audio/')
      if (!isImage && !isVideo && !isAudio) continue
      const type = isImage ? 'image' : isVideo ? 'video' : 'music'
      // ★ 在 drop 同步阶段就把落点换算为 flow 坐标，避免 await 上传期间画布平移/缩放导致落点漂移；
      //   screenToFlowCoordinate 会扣除画布容器 DOM 偏移（project 不会），保证落点准确
      const screenPos = { x: clientX + offset, y: clientY + offset }
      const flowPos = options.screenToFlowCoordinate ? options.screenToFlowCoordinate(screenPos) : undefined
      offset += offsetStep
      try {
        const canvasIdRaw = options.currentCanvasId.value || String(options.route.query.canvasId || '') || 'unknown'
        const audioDuration = isAudio ? await readAudioDuration(file) : undefined
        const serverUrl = await uploadBlobToConfiguredStorage(file, file.name || (isImage ? 'image.png' : isVideo ? 'video.mp4' : 'audio.mp3'), String(canvasIdRaw || 'unknown'))
        if (!isCurrentCanvas(startedCanvasId)) return
        const nodeId = options.createNodeAt(type, { title: file.name, content: serverUrl }, flowPos ? { flowPos } : { screenPos })
        const patch: any = { title: file.name, content: serverUrl, isObjectUrl: false }
        if (type === 'music') patch.musicGenInfo = { musicUrl: serverUrl, musicUrls: [serverUrl], duration: audioDuration, size: file.size, mimeType: file.type, name: file.name, time: Date.now() }
        options.updateNodeData(nodeId, patch as any)
        try { options.updateNodeInternals([nodeId]) } catch {}
        if (type === 'image') { try { options.propagateImageToConnectedImages(nodeId) } catch {} }
        if (type === 'music') { try { options.runConnectedTextFromFileSource(nodeId, 'music') } catch {} }
        try { options.safeSendCanvasCollabEvent('node_update', { id: nodeId, patch: { data: patch } }) } catch {}
      } catch {
        if (!isCurrentCanvas(startedCanvasId)) return
        notifyUploadNotSaved()
      }
    }
  }

  async function onUploadImage(id: string, e: Event) {
    const startedCanvasId = String(options.currentCanvasId.value || '')
    options.updateNodeData(id, { isLoading: true, progress: null, uploading: true } as any)
    const input = e.target as HTMLInputElement
    const file = input.files && input.files[0]
    if (!file) { options.updateNodeData(id, { isLoading: false, uploading: false } as any); return }
    let serverUrl = ''
    try {
      const rsp: any = await uploadFile(file)
      serverUrl = extractStableUploadUrl(rsp)
    } catch {}
    if (!isCurrentCanvas(startedCanvasId)) return
    if (serverUrl) {
      const patch = { title: file.name, content: serverUrl, isObjectUrl: false }
      options.updateNodeData(id, patch as any)
      try { options.updateNodeInternals([id]) } catch {}
      try { options.propagateImageToConnectedImages(id) } catch {}
      try { options.runConnectedTextFromFileSource(id, 'image') } catch {}
      try { options.safeSendCanvasCollabEvent('node_update', { id, patch: { data: patch } }) } catch {}
    } else {
      notifyUploadNotSaved()
    }
    input.value = ''
    options.updateNodeData(id, { isLoading: false, uploading: false } as any)
  }

  async function onImageSegment(id: string) {
    try {
      const startedCanvasId = String(options.currentCanvasId.value || '')
      const node = options.findNode(id) as any
      const src = String((node?.data || {}).content || '')
      if (!src) { try { options.ms.warning('当前节点没有图片') } catch {} ; return }
      const rect = options.getNodeRect(id)
      const base = rect ? { x: rect.left + rect.width + 36, y: rect.top + 12 } : { x: window.innerWidth / 2 + 180, y: window.innerHeight / 2 }
      const newId = options.createNodeAt('image', { title: '抠图结果', content: '' }, { screenPos: base })
      options.updateNodeData(newId, { isLoading: true, progress: null } as any)
      try { options.updateNodeInternals([newId]) } catch {}
      try { options.safeSendCanvasCollabEvent('node_update', { id: newId, patch: { data: { isLoading: true, progress: null } } }) } catch {}
      try { options.onConnect({ source: id, target: newId } as any) } catch {}
      let taskId = ''
      try {
        const rsp: any = await ImgActionsApi.add(src, String(options.currentCanvasId.value || ''))
        taskId = String(
          rsp?.data?.task_id || rsp?.data?.taskId || rsp?.task_id || rsp?.taskId || ''
        )
        if (!isCurrentCanvas(startedCanvasId)) return
        if (taskId) {
          options.updateNodeData(newId, { segTaskId: taskId, segStatus: 'processing', originalImageUrl: src } as any)
          try { options.safeSendCanvasCollabEvent('node_update', { id: newId, patch: { data: { segTaskId: taskId, segStatus: 'processing', originalImageUrl: src } } }) } catch {}
        }
      } catch (e: any) {
        options.updateNodeData(newId, { isLoading: false } as any)
        try { options.updateNodeData(newId, { segStatus: 'error', segError: String(e?.message || '抠图任务创建失败') } as any) } catch {}
        try { options.ms.error(String(e?.message || '抠图任务创建失败')) } catch {}
        return
      }
      if (!taskId) {
        options.updateNodeData(newId, { isLoading: false } as any)
        try { options.updateNodeData(newId, { segStatus: 'error', segError: '抠图任务创建失败' } as any) } catch {}
        try { options.ms.error('抠图任务创建失败') } catch {}
        return
      }
      segPollingTimers[newId] = setInterval(async () => {
        if (!isCurrentCanvas(startedCanvasId)) { clearInterval(segPollingTimers[newId]); delete segPollingTimers[newId]; return }
        try {
          const infoRsp: any = await ImgActionsApi.info(taskId)
          const data: any = infoRsp?.data ?? infoRsp
          const state = Number(data?.state ?? data?.status ?? 0)
          const url = data?.image || data?.modifyImageUrl || (data?.data && data?.data.image)
          if (url && (state === 1 || !('state' in data))) {
            commitNodeData(newId, { content: url, isLoading: false, progress: null, segStatus: 'done', segResponse: data }, 'segment-result')
            try { options.updateNodeInternals([newId]) } catch {}
            try { options.ms.success('抠图完成') } catch {}
            clearInterval(segPollingTimers[newId])
            delete segPollingTimers[newId]
          }
        } catch (err: any) {
          if (isLocalNetworkAbnormal(err)) return
          try { options.ms.error(String(err?.message || '抠图失败')) } catch {}
          options.updateNodeData(newId, { isLoading: false, segStatus: 'error', segError: String(err?.message || '抠图失败') } as any)
          clearInterval(segPollingTimers[newId])
          delete segPollingTimers[newId]
        }
      }, 2000)
    } catch {}
  }

  async function onImageUpscale(id: string, factor: 2 | 4) {
    try {
      const startedCanvasId = String(options.currentCanvasId.value || '')
      const node = options.findNode(id) as any
      const src = String((node?.data || {}).content || '')
      if (!src) { try { options.ms.warning('当前节点没有图片') } catch {} ; return }
      const rect = options.getNodeRect(id)
      const base = rect ? { x: rect.left + rect.width + 36, y: rect.top + 12 } : { x: window.innerWidth / 2 + 180, y: window.innerHeight / 2 }
      const newId = options.createNodeAt('image', { title: `高清放大${factor}倍`, content: '' }, { screenPos: base })
      options.updateNodeData(newId, { isLoading: true, progress: null } as any)
      try { options.updateNodeInternals([newId]) } catch {}
      try { options.safeSendCanvasCollabEvent('node_update', { id: newId, patch: { data: { isLoading: true, progress: null } } }) } catch {}
      try { options.onConnect({ source: id, target: newId } as any) } catch {}
      let taskId = ''
      try {
        const rsp: any = await ImgActionsApi.addScale(src, factor, String(options.currentCanvasId.value || ''))
        taskId = String(
          rsp?.data?.task_id || rsp?.data?.taskId || rsp?.task_id || rsp?.taskId || ''
        )
        if (!isCurrentCanvas(startedCanvasId)) return
        if (taskId) {
          options.updateNodeData(newId, { upscaleTaskId: taskId, upscaleStatus: 'processing', originalImageUrl: src, upscaleFactor: factor } as any)
          try { options.safeSendCanvasCollabEvent('node_update', { id: newId, patch: { data: { upscaleTaskId: taskId, upscaleStatus: 'processing', originalImageUrl: src, upscaleFactor: factor } } }) } catch {}
        }
      } catch (e: any) {
        options.updateNodeData(newId, { isLoading: false } as any)
        try { options.updateNodeData(newId, { upscaleStatus: 'error', upscaleError: String(e?.message || '高清放大任务创建失败') } as any) } catch {}
        try { options.ms.error(String(e?.message || '高清放大任务创建失败')) } catch {}
        return
      }
      if (!taskId) {
        options.updateNodeData(newId, { isLoading: false } as any)
        try { options.updateNodeData(newId, { upscaleStatus: 'error', upscaleError: '高清放大任务创建失败' } as any) } catch {}
        try { options.ms.error('高清放大任务创建失败') } catch {}
        return
      }
      upscalePollingTimers[newId] = setInterval(async () => {
        if (!isCurrentCanvas(startedCanvasId)) { clearInterval(upscalePollingTimers[newId]); delete upscalePollingTimers[newId]; return }
        try {
          const infoRsp: any = await ImgActionsApi.info(taskId)
          const data: any = infoRsp?.data ?? infoRsp
          const state = Number(data?.state ?? data?.status ?? 0)
          const url = data?.image || data?.modifyImageUrl || (data?.data && data?.data.image)
          if (url && (state === 1 || !('state' in data))) {
            commitNodeData(newId, { content: url, isLoading: false, progress: null, upscaleStatus: 'done', upscaleResponse: data }, 'upscale-result')
            try { options.updateNodeInternals([newId]) } catch {}
            try { options.ms.success('高清放大完成') } catch {}
            clearInterval(upscalePollingTimers[newId])
            delete upscalePollingTimers[newId]
          }
        } catch (err: any) {
          if (isLocalNetworkAbnormal(err)) return
          try { options.ms.error(String(err?.message || '高清放大失败')) } catch {}
          options.updateNodeData(newId, { isLoading: false, upscaleStatus: 'error', upscaleError: String(err?.message || '高清放大失败') } as any)
          clearInterval(upscalePollingTimers[newId])
          delete upscalePollingTimers[newId]
        }
      }, 2000)
    } catch {}
  }

  async function uploadBlobToConfiguredStorage(blob: Blob, filename: string, canvasId?: string) {
    const canvasIdRaw = canvasId || options.currentCanvasId.value || 'unknown'
    const canvasIdSafe = String(canvasIdRaw || 'unknown').replace(/[^a-zA-Z0-9-_]/g, '_')
    const file = new File([blob], filename || 'upload.bin', { type: blob.type || 'application/octet-stream' })
    const response = await uploadFileDirect(file, { dir: `canvas/${canvasIdSafe}` })
    return response.data
  }

  async function onImageCrop(id: string, blob: Blob, cropInfo?: Record<string, any>) {
    try {
      const startedCanvasId = String(options.currentCanvasId.value || '')
      const node = options.findNode(id) as any
      if (!node) return
      if (!blob) { try { options.ms.warning(t('canvas.cropper.cropFailed')) } catch {} ; return }
      const src = String((node?.data || {}).content || '')
      const rect = options.getNodeRect(id)
      const base = rect ? { x: rect.left + rect.width + 36, y: rect.top + 12 } : { x: window.innerWidth / 2 + 180, y: window.innerHeight / 2 }
      const baseTitle = String((node?.data || {}).title || '').trim()
      const nextTitle = t('canvas.nodes.crop')
      const newId = options.createNodeAt('image', { title: nextTitle, content: '' }, { screenPos: base })
      options.updateNodeData(newId, { isLoading: true, uploading: true, progress: null } as any)
      try { options.updateNodeInternals([newId]) } catch {}
      try { options.safeSendCanvasCollabEvent('node_update', { id: newId, patch: { data: { isLoading: true, uploading: true, progress: null } } }) } catch {}
      try { options.onConnect({ source: id, target: newId } as any) } catch {}

      const outputType = String(cropInfo?.outputType || 'png').toLowerCase()
      const ext = outputType === 'jpeg' ? 'jpg' : outputType
      const safeTitle = baseTitle ? baseTitle.replace(/[^a-zA-Z0-9-_]/g, '_') : 'crop'
      const filename = `${safeTitle || 'crop'}.${ext}`
      let url = ''
      try {
        url = await uploadBlobToConfiguredStorage(blob, filename, String(options.currentCanvasId.value || ''))
      } catch (err: any) {
        try { options.ms.warning(t('canvas.cropper.uploadFailed')) } catch {}
      }

      if (!isCurrentCanvas(startedCanvasId)) return
      const payload: any = {
        isLoading: false,
        uploading: false,
        progress: null,
        cropInfo: {
          sourceId: id,
          sourceUrl: src,
          ratio: cropInfo?.ratio || '',
          ratioMode: cropInfo?.ratioMode || '',
          outputType: cropInfo?.outputType || outputType,
          outputQuality: cropInfo?.outputQuality,
          width: cropInfo?.width,
          height: cropInfo?.height,
          time: Date.now(),
        },
      }
      if (url) {
        payload.content = url
        payload.isObjectUrl = false
      } else {
        const localUrl = URL.createObjectURL(blob)
        payload.content = localUrl
        payload.isObjectUrl = true
      }
      commitNodeData(newId, payload, 'crop-result')
      try { options.updateNodeInternals([newId]) } catch {}
    } catch {}
  }

  async function onImageExpand(id: string, blob: Blob, expandInfo?: Record<string, any>) {
    try {
      const startedCanvasId = String(options.currentCanvasId.value || '')
      const node = options.findNode(id) as any
      if (!node) return
      if (!blob) { try { options.ms.warning(t('canvas.cropper.cropFailed')) } catch {} ; return }
      const src = String((node?.data || {}).content || '')
      const rect = options.getNodeRect(id)
      const base = rect ? { x: rect.left + rect.width + 36, y: rect.top + 12 } : { x: window.innerWidth / 2 + 180, y: window.innerHeight / 2 }
      const baseTitle = String((node?.data || {}).title || '').trim()
      const nextTitle = t('canvas.nodes.expand')
      const newId = options.createNodeAt('image', { title: nextTitle, content: '' }, { screenPos: base })
      options.updateNodeData(newId, { isLoading: true, uploading: true, progress: null } as any)
      try { options.updateNodeInternals([newId]) } catch {}
      try { options.safeSendCanvasCollabEvent('node_update', { id: newId, patch: { data: { isLoading: true, uploading: true, progress: null } } }) } catch {}
      try { options.onConnect({ source: id, target: newId } as any) } catch {}

      const outputType = String(expandInfo?.outputType || 'png').toLowerCase()
      const ext = outputType === 'jpeg' ? 'jpg' : outputType
      const safeTitle = baseTitle ? baseTitle.replace(/[^a-zA-Z0-9-_]/g, '_') : 'expand'
      const filename = `${safeTitle || 'expand'}.${ext}`
      let url = ''
      try {
        url = await uploadBlobToConfiguredStorage(blob, filename, String(options.currentCanvasId.value || ''))
      } catch (err: any) {
        try { options.ms.warning(t('canvas.cropper.uploadFailed')) } catch {}
      }

      if (!isCurrentCanvas(startedCanvasId)) return
      const payload: any = {
        isLoading: false,
        uploading: false,
        progress: null,
        expandInfo: {
          sourceId: id,
          sourceUrl: src,
          ratio: expandInfo?.ratio || '',
          ratioMode: expandInfo?.ratioMode || '',
          outputType: expandInfo?.outputType || outputType,
          outputQuality: expandInfo?.outputQuality,
          width: expandInfo?.width,
          height: expandInfo?.height,
          background: '#ffffff',
          time: Date.now(),
        },
      }
      let refUrl = ''
      if (url) {
        payload.content = url
        payload.isObjectUrl = false
        refUrl = url
      } else {
        const localUrl = URL.createObjectURL(blob)
        payload.content = localUrl
        payload.isObjectUrl = true
        refUrl = localUrl
      }
      commitNodeData(newId, payload, 'expand-result')
      try { options.updateNodeInternals([newId]) } catch {}
      return { id: newId, refUrl }
    } catch {}
  }

  async function onVideoHd(id: string, resolution: '720P' | '1080P') {
    try {
      await startVideoHdTask(id, resolution)
    } catch {}
  }

  async function startVideoHdTask(sourceId: string, resolution: '720P' | '1080P', targetId?: string) {
    const startedCanvasId = String(options.currentCanvasId.value || '')
    const node = options.findNode(sourceId) as any
    const src = String((node?.data || {}).content || '')
    if (!src) { try { options.ms.warning('当前节点没有视频') } catch {} ; return }
    if (resolution === '720P') {
      const meta = await getVideoMeta(src, 5000)
      if (meta && (meta.height >= 1080 || meta.width >= 1920)) {
        try { options.ms.warning('不支持该尺寸高清') } catch {}
        return
      }
    }

    let newId = targetId
    if (!newId) {
      const rect = options.getNodeRect(sourceId)
      const base = rect ? { x: rect.left + rect.width + 36, y: rect.top + 12 } : { x: window.innerWidth / 2 + 180, y: window.innerHeight / 2 }
      newId = String(options.createNodeAt('video', { title: `视频高清${resolution}`, content: '' }, { screenPos: base }) as any)
      try { options.onConnect({ source: sourceId, target: newId } as any) } catch {}
    } else {
      try {
        const existing = (options.edges.value as any[]).some((e: any) => String(e?.source || '') === String(sourceId) && String(e?.target || '') === String(newId))
        if (!existing) { try { options.onConnect({ source: sourceId, target: newId } as any) } catch {} }
      } catch {}
    }
    if (!newId) return
    const resultId = newId

    if (videoHdPollingTimers[resultId]) {
      try { clearInterval(videoHdPollingTimers[resultId]) } catch {}
      delete videoHdPollingTimers[resultId]
    }

    const hdInfo = { sourceUrl: src, resolution, status: 'processing', sourceNodeId: sourceId }
    options.updateNodeData(resultId, { isLoading: true, progress: null, error: null, videoHdInfo: hdInfo } as any)
    try { options.updateNodeInternals([resultId]) } catch {}
    try { options.safeSendCanvasCollabEvent('node_update', { id: resultId, patch: { data: { isLoading: true, progress: null, error: null, videoHdInfo: hdInfo } } }) } catch {}

    let jobId = ''
    try {
      const rsp: any = await VideoEnhanceApi.superResolve(src, resolution, String(options.currentCanvasId.value || ''))
      jobId = String(rsp?.data?.job_id || rsp?.data?.jobId || rsp?.job_id || rsp?.jobId || rsp?.data?.request_id || rsp?.request_id || '')
      if (!isCurrentCanvas(startedCanvasId)) return
      if (jobId) {
        options.updateNodeData(resultId, { videoHdInfo: { ...hdInfo, jobId } } as any)
        try { options.safeSendCanvasCollabEvent('node_update', { id: resultId, patch: { data: { videoHdInfo: { ...hdInfo, jobId } } } }) } catch {}
      }
    } catch (e: any) {
      options.updateNodeData(resultId, { isLoading: false } as any)
      try { options.updateNodeData(resultId, { error: { message: String(e?.message || '视频高清任务创建失败') }, videoHdInfo: { ...hdInfo, status: 'error' } } as any) } catch {}
      try { options.ms.error(String(e?.message || '视频高清任务创建失败')) } catch {}
      return
    }
    if (!jobId) {
      options.updateNodeData(resultId, { isLoading: false } as any)
      try { options.updateNodeData(resultId, { error: { message: '视频高清任务创建失败' }, videoHdInfo: { ...hdInfo, status: 'error' } } as any) } catch {}
      try { options.ms.error('视频高清任务创建失败') } catch {}
      return
    }

    videoHdPollingTimers[resultId] = setInterval(async () => {
      if (!isCurrentCanvas(startedCanvasId)) { clearInterval(videoHdPollingTimers[resultId]); delete videoHdPollingTimers[resultId]; return }
      try {
        const infoRsp: any = await VideoEnhanceApi.result(jobId)
        const data: any = infoRsp?.data ?? infoRsp
        const state = String(data?.state || data?.status || '').toUpperCase()
        const progressRaw = data?.progress
        const progress = typeof progressRaw === 'number' ? progressRaw : (typeof progressRaw === 'string' ? parseInt(String(progressRaw).replace('%','')) : undefined)
        if (state === 'SUCCEEDED' || state === 'SUCCESS' || state === 'FINISHED') {
          const url = String(data?.video_url || data?.videoUrl || '').trim()
          const coverUrl = String(data?.cover_url || data?.coverUrl || '').trim()
          if (url) {
            commitNodeData(resultId, { title: '高清视频', content: url, coverUrl: coverUrl || undefined, isObjectUrl: false, isLoading: false, progress: 100, error: null, videoHdInfo: { ...hdInfo, jobId, status: 'done', progress: 100 } }, 'video-hd-result')
            try { options.updateNodeInternals([resultId]) } catch {}
            try { options.ms.success('视频高清完成') } catch {}
            clearInterval(videoHdPollingTimers[resultId])
            delete videoHdPollingTimers[resultId]
          }
          return
        }
        if (state === 'FAILED' || state === 'FAIL' || state === 'ERROR' || state === 'PROCESS_FAILED') {
          const msg = String(data?.message || data?.errorMessage || data?.error_code || data?.errorCode || '视频高清失败')
          options.updateNodeData(resultId, { isLoading: false, error: { message: msg }, videoHdInfo: { ...hdInfo, jobId, status: 'error', progress } } as any)
          try { options.safeSendCanvasCollabEvent('node_update', { id: resultId, patch: { data: { isLoading: false, error: { message: msg }, videoHdInfo: { ...hdInfo, jobId, status: 'error', progress } } } }) } catch {}
          try { options.ms.error(msg) } catch {}
          clearInterval(videoHdPollingTimers[resultId])
          delete videoHdPollingTimers[resultId]
          return
        }
        if (typeof progress === 'number') {
          options.updateNodeData(resultId, { progress } as any)
          try { options.safeSendCanvasCollabEvent('node_update', { id: resultId, patch: { data: { progress } } }) } catch {}
        }
      } catch (err: any) {
        if (isLocalNetworkAbnormal(err)) return
        try { options.ms.error(String(err?.message || '视频高清失败')) } catch {}
        options.updateNodeData(resultId, { isLoading: false, error: { message: String(err?.message || '视频高清失败') }, videoHdInfo: { ...hdInfo, jobId, status: 'error' } } as any)
        clearInterval(videoHdPollingTimers[resultId])
        delete videoHdPollingTimers[resultId]
      }
    }, 3000)
  }

  async function getVideoMeta(url: string, timeoutMs = 5000): Promise<{ width: number; height: number } | null> {
    return new Promise((resolve) => {
      let done = false
      const video = document.createElement('video')
      const finish = (meta: { width: number; height: number } | null) => {
        if (done) return
        done = true
        try { video.removeAttribute('src') } catch {}
        try { video.load() } catch {}
        resolve(meta)
      }
      const timer = window.setTimeout(() => finish(null), timeoutMs)
      video.preload = 'metadata'
      video.muted = true
      video.playsInline = true
      video.crossOrigin = 'anonymous'
      video.onloadedmetadata = () => {
        window.clearTimeout(timer)
        const width = Number(video.videoWidth || 0)
        const height = Number(video.videoHeight || 0)
        if (width > 0 && height > 0) finish({ width, height })
        else finish(null)
      }
      video.onerror = () => {
        window.clearTimeout(timer)
        finish(null)
      }
      video.src = url
    })
  }

  async function onUploadVideo(id: string, e: Event) {
    const startedCanvasId = String(options.currentCanvasId.value || '')
    options.updateNodeData(id, { isLoading: true, progress: null, uploading: true } as any)
    const input = e.target as HTMLInputElement
    const file = input.files && input.files[0]
    if (!file) { options.updateNodeData(id, { isLoading: false, uploading: false } as any); return }
    let serverUrl = ''
    try {
      const rsp: any = await uploadFile(file)
      serverUrl = extractStableUploadUrl(rsp)
    } catch {}
    if (!isCurrentCanvas(startedCanvasId)) return
    if (serverUrl) {
      const patch = { title: file.name, content: serverUrl, isObjectUrl: false, seedanceDraftTask: null, seedanceFinalSource: null }
      options.updateNodeData(id, patch as any)
      try { options.runConnectedTextFromFileSource(id, 'video') } catch {}
      try { options.safeSendCanvasCollabEvent('node_update', { id, patch: { data: patch } }) } catch {}
    } else {
      notifyUploadNotSaved()
    }
    input.value = ''
    options.updateNodeData(id, { isLoading: false, uploading: false } as any)
  }

  async function onUploadAudio(id: string, e: Event) {
    const startedCanvasId = String(options.currentCanvasId.value || '')
    options.updateNodeData(id, { isLoading: true, progress: null, uploading: true } as any)
    const input = e.target as HTMLInputElement
    const file = input.files && input.files[0]
    if (!file) { options.updateNodeData(id, { isLoading: false, uploading: false } as any); return }
    let serverUrl = ''
    const audioDuration = await readAudioDuration(file)
    try {
      const rsp: any = await uploadFile(file)
      serverUrl = extractStableUploadUrl(rsp)
    } catch {}
    if (!isCurrentCanvas(startedCanvasId)) return
    if (serverUrl) {
      const node = options.findNode(id) as any
      const prev: any = (node as any)?.data?.musicGenInfo || {}
      const nextInfo = { ...prev, musicUrl: serverUrl, musicUrls: [serverUrl], duration: audioDuration, size: file.size, mimeType: file.type, name: file.name, time: Date.now() }
      const patch = { title: file.name, content: serverUrl, isObjectUrl: false, musicGenInfo: nextInfo }
      options.updateNodeData(id, patch as any)
      try { options.safeSendCanvasCollabEvent('node_update', { id, patch: { data: patch } }) } catch {}
      try { options.runConnectedTextFromFileSource(id, 'music') } catch {}
    } else {
      notifyUploadNotSaved()
    }
    input.value = ''
    options.updateNodeData(id, { isLoading: false, uploading: false } as any)
  }

  return {
    onDrop,
    onUploadImage,
    onImageSegment,
    onImageUpscale,
    onImageCrop,
    onImageExpand,
    uploadBlobToConfiguredStorage,
    onVideoHd,
    onUploadVideo,
    onUploadAudio,
    cleanupPollingTimers,
  }
}
