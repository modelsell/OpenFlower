export type GenerationKind = 'image' | 'video' | 'music'

export function buildGenerationRunPatch(kind: GenerationKind, runId: string, extra: Record<string, any> = {}) {
  const id = String(runId || '').trim()
  return {
    ...extra,
    currentGenerationType: kind,
    currentGenerationRunId: id,
    currentGenerationUpdatedAt: Date.now(),
  }
}

export function isCurrentGenerationRun(node: any, kind: GenerationKind, runId: string) {
  const expected = String(runId || '').trim()
  if (!expected) return true
  const data = node?.data || {}
  const currentRunId = String(data.currentGenerationRunId || '').trim()
  const currentType = String(data.currentGenerationType || '').trim()
  if (!currentRunId) return true
  return currentRunId === expected && (!currentType || currentType === kind)
}

export function durableGenerationPayload(payload: any, kind: GenerationKind, runId?: string) {
  return {
    ...(payload || {}),
    durable: true,
    generation: {
      kind,
      nodeId: String(payload?.id || '').trim(),
      runId: String(runId || payload?.patch?.data?.currentGenerationRunId || ''),
    },
  }
}
