<script setup lang="ts">
import { NAvatar } from 'naive-ui'
import { t } from '@/locales'

type CursorInfo = { x?: number; y?: number; color?: string }
type ViewportInfo = { x: number; y: number; zoom: number }
type ViewerInfo = { avatar?: string; username?: string }
type RectInfo = { left: number; top: number; width: number; height: number }

type GetNodeRect = (id: string) => RectInfo | null

type UidColor = (id: string) => string

const props = defineProps<{
  remoteCursors: Record<string, CursorInfo>
  viewport: ViewportInfo
  collabViewerMap: Record<string, ViewerInfo>
  nodeLocks: Record<string, string>
  clientId: string | number
  getNodeRect: GetNodeRect
  uidColor: UidColor
}>()
</script>

<template>
  <div class="fixed inset-0 pointer-events-none z-[200]">
    <div
      v-for="(c, id) in props.remoteCursors"
      :key="id"
      class="absolute"
      :style="{ left: ((c.x || 0) * props.viewport.zoom + props.viewport.x) + 'px', top: ((c.y || 0) * props.viewport.zoom + props.viewport.y) + 'px' }"
    >
      <div :style="{ width: '8px', height: '8px', borderRadius: '999px', background: c.color, boxShadow: '0 0 0 2px rgba(0,0,0,0.08)' }"></div>
      <div class="mt-1 flex items-center gap-1">
        <n-avatar :size="18" :src="(props.collabViewerMap[String(id)] || {}).avatar || ''" />
        <span class="text-[10px] text-gray-600">{{ (props.collabViewerMap[String(id)] || {}).username || '' }}</span>
      </div>
    </div>
  </div>
  <div class="fixed inset-0 pointer-events-none z-[150]">
    <template v-for="(owner, nid) in props.nodeLocks">
      <div
        v-if="owner && String(owner) !== String(props.clientId)"
        :key="nid"
        class="absolute"
        :style="(() => {
          const rect = props.getNodeRect(String(nid))
          return rect
            ? { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' }
            : { display: 'none' }
        })()"
      >
        <div :style="{ border: '2px dashed ' + props.uidColor(String(owner)), borderRadius: '12px', width: '100%', height: '100%' }"></div>
        <div
          class="absolute -top-2 -right-2 flex items-center gap-1 bg-white/90 dark:bg-[#1f2430]/90 rounded-full px-2 py-1 shadow"
          :style="{ border: '1px solid ' + props.uidColor(String(owner)) }"
        >
          <n-avatar :size="18" :src="(props.collabViewerMap[String(owner)] || {}).avatar || ''" />
          <span class="text-[10px] text-gray-700 dark:text-gray-300">{{ (props.collabViewerMap[String(owner)] || {}).username || t('canvas.leftToolbar.collaborator') }}</span>
        </div>
      </div>
    </template>
  </div>
</template>
