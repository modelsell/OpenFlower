import { computed, type Ref } from 'vue'
import type { Node } from '@vue-flow/core'

export function useCanvasSelection(args: { nodes: Ref<Node[]>; getSelectedNodes: Ref<Node[] | any[]> }) {
  const selectedNodes = computed(() => {
    const selected = (args.getSelectedNodes.value || []) as any[]
    if (selected.length) return selected
    return (args.nodes.value as any[]).filter((n: any) => !!(n as any)?.selected)
  })
  const selectedNodeCount = computed(() => (selectedNodes.value || []).length)
  const selectedIsGroup = computed(() => {
    if (selectedNodeCount.value !== 1) return false
    const node = (selectedNodes.value || [])[0] as any
    return String(node?.type || '') === 'group'
  })
  const canGroupSelected = computed(() => selectedNodeCount.value > 1 && !selectedIsGroup.value)
  const canUngroupSelected = computed(() => selectedIsGroup.value)
  const showMultiSelectToolbar = computed(() => selectedNodeCount.value > 1 || selectedIsGroup.value)

  return {
    selectedNodes,
    selectedNodeCount,
    selectedIsGroup,
    canGroupSelected,
    canUngroupSelected,
    showMultiSelectToolbar,
  }
}
