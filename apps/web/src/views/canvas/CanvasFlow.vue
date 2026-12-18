<script setup lang="ts">
import { VueFlow, type Connection, type Edge, type Node } from '@vue-flow/core'
import { Background, BackgroundVariant, MiniMap } from '@vue-flow/additional-components'

const props = defineProps<{
  nodes: Node[]
  edges: Edge[]
  nodeTypes: Record<string, any>
  applyDefault: boolean
  selectNodesOnDrag: boolean
  elementsSelectable: boolean
  selectionKeyCode: any
  multiSelectionKeyCode: any
  panActivationKeyCode: any
  panOnDrag: boolean
  zoomOnScroll: boolean
  panOnScroll: boolean
  onlyRenderVisibleElements: boolean
  panOnScrollSpeed: number
  nodesDraggable: boolean
  minZoom: number
  isDark: boolean
  deleteKeyCode?: any
}>()

const emit = defineEmits<{
  (e: 'update:nodes', v: Node[]): void
  (e: 'update:edges', v: Edge[]): void
  (e: 'connect', v: Connection): void
  (e: 'pane-ready'): void
  (e: 'move-start'): void
  (e: 'viewport-change-end'): void
}>()
</script>

<template>
  <VueFlow
    :nodes="props.nodes"
    :edges="props.edges"
    :apply-default="props.applyDefault"
    :select-nodes-on-drag="props.selectNodesOnDrag"
    :elements-selectable="props.elementsSelectable"
    :selection-key-code="props.selectionKeyCode"
    :multi-selection-key-code="props.multiSelectionKeyCode"
    :pan-activation-key-code="props.panActivationKeyCode"
    :pan-on-drag="props.panOnDrag"
    :zoom-on-scroll="props.zoomOnScroll"
    :pan-on-scroll="props.panOnScroll"
    :only-render-visible-elements="props.onlyRenderVisibleElements"
    :pan-on-scroll-speed="props.panOnScrollSpeed"
    :nodes-draggable="props.nodesDraggable"
    :delete-key-code="props.deleteKeyCode"
    :min-zoom="props.minZoom"
    :node-types="props.nodeTypes"
    @update:nodes="emit('update:nodes', $event)"
    @update:edges="emit('update:edges', $event)"
    @connect="emit('connect', $event)"
    @pane-ready="emit('pane-ready')"
    @move-start="emit('move-start')"
    @move-end="emit('viewport-change-end')"
    @viewport-change-end="emit('viewport-change-end')"
    :elevate-nodes-on-select="false"
    :elevate-edges-on-select="false"
  >
    <Background :variant="BackgroundVariant.Dots" :pattern-color="props.isDark ? '#444' : '#666'" :gap="20" />
    <MiniMap
      class="canvas-minimap"
      :node-color="props.isDark ? '#2f3033' : '#f8fafc'"
      :node-stroke-color="props.isDark ? '#70737a' : '#94a3b8'"
      :node-stroke-width="2"
      :node-border-radius="6"
      :mask-color="props.isDark ? 'rgba(12, 12, 14, 0.58)' : 'rgba(248, 250, 252, 0.58)'"
      :mask-stroke-color="props.isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(15, 23, 42, 0.18)'"
      :mask-stroke-width="1"
      :width="180"
      :height="120"
      pannable
      zoomable
    />
  </VueFlow>
</template>

<style scoped>
:deep(.canvas-minimap) {
  right: 16px;
  bottom: 16px;
  z-index: 20;
  overflow: hidden;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(14px);
  pointer-events: auto;
}

:global(.dark) :deep(.canvas-minimap),
:deep(.canvas-minimap.dark) {
  border-color: rgba(63, 63, 70, 0.82);
  background: rgba(24, 24, 24, 0.72);
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.34);
}

:deep(.canvas-minimap svg) {
  display: block;
}
</style>
