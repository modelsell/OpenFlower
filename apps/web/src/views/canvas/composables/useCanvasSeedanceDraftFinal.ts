import { buildSeedanceDraftFinalPayload } from '@/views/video/seedanceDraft'
import { normalizeSeedance25Options } from './utils/seedance25Canvas'
import { getCanvasSeedanceDraftEligibility, getCanvasSeedanceFinalEligibility } from './utils/seedanceDraftCanvas'

export function createCanvasSeedanceDraftFinalHandler(deps: {
  findNode: (id: string) => any
  getUserId: () => string
  getCanvasId: () => string
  createFinalNode: (sourceId: string, prompt: string) => string
  updateNodeData: (id: string, patch: any) => void
  sendNodeUpdate: (id: string, patch: any) => void
  ensureObserved: (id: string) => void
  sendBuilt: (id: string, payload: { mode: string; catalogModel: string; body: any }, canvasId: string) => Promise<void>
  warn: (message: string) => void
}) {
  const submitting = new Set<string>()
  return async (sourceId: string) => {
    if (submitting.has(sourceId)) return
    const data = deps.findNode(sourceId)?.data || {}
    const eligibility = getCanvasSeedanceDraftEligibility(sourceId, data, Date.now(), deps.getUserId())
    if (!eligibility.allowed) { deps.warn(eligibility.reason); return }
    submitting.add(sourceId)
    try {
      const task = data.seedanceDraftTask
      const options = normalizeSeedance25Options(data.videoGenInfo?.seedanceOptions)
      const catalogModel = task.catalogModel || task.model
      const body = buildSeedanceDraftFinalPayload({ model: task.model, catalogModel, draftTaskId: task.taskId,
        outputFormat: task.outputFormat || options.outputFormat, returnLastFrame: task.returnLastFrame ?? options.returnLastFrame, watermark: task.watermark ?? options.watermark })
      const id = deps.createFinalNode(sourceId, data.videoGenInfo?.prompt || '')
      if (!deps.findNode(id)) return
      const info = { ...(data.videoGenInfo || {}), mode: catalogModel, resolution: '1080p', seedanceOptions: { ...options, draft: false } }
      const patch = { videoGenInfo: info, seedanceFinalSource: { nodeId: id, task: { ...task }, body: { ...body } } }
      deps.updateNodeData(id, patch)
      deps.sendNodeUpdate(id, patch)
      deps.ensureObserved(id)
      await deps.sendBuilt(id, { mode: 'seedanceModel', catalogModel, body }, deps.getCanvasId())
    } finally {
      submitting.delete(sourceId)
    }
  }
}

/** Final retries retain the original draft and output controls without creative input. */
export function createCanvasSeedanceFinalRetryHandler(deps: {
  findNode: (id: string) => any
  getUserId: () => string
  getCanvasId: () => string
  ensureObserved: (id: string) => void
  sendBuilt: (id: string, payload: { mode: string; catalogModel: string; body: any }, canvasId: string) => Promise<void>
  warn: (message: string) => void
}) {
  const submitting = new Set<string>()
  return async (id: string) => {
    if (submitting.has(id)) return
    const data = deps.findNode(id)?.data || {}
    const eligibility = getCanvasSeedanceFinalEligibility(id, data, Date.now(), deps.getUserId())
    if (!eligibility.allowed) { deps.warn(eligibility.reason); return }
    submitting.add(id)
    try {
      const source = data.seedanceFinalSource
      const body = buildSeedanceDraftFinalPayload({ model: source.task.model, catalogModel: source.task.catalogModel || source.task.model, draftTaskId: source.task.taskId,
        outputFormat: source.body?.output_format, returnLastFrame: source.body?.return_last_frame, watermark: source.body?.watermark })
      deps.ensureObserved(id)
      await deps.sendBuilt(id, { mode: 'seedanceModel', catalogModel: body.catalogModel || body.model, body }, deps.getCanvasId())
    } finally {
      submitting.delete(id)
    }
  }
}
