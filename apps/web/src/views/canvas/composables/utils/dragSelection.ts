export function shouldCollapseSelectionOnNodeDragStart(input: {
  nodeId: string
  selectedIds: string[]
  lastPlainNodeClickId?: string | null
  explicitMultiSelectActive?: boolean
}) {
  const nodeId = String(input.nodeId || '').trim()
  if (!nodeId) return false
  if (input.explicitMultiSelectActive) return false

  const selectedIds = Array.from(new Set((input.selectedIds || []).map((id) => String(id || '').trim()).filter(Boolean)))
  if (selectedIds.length <= 1) return false
  if (!selectedIds.includes(nodeId)) return false

  return String(input.lastPlainNodeClickId || '') === nodeId
}
