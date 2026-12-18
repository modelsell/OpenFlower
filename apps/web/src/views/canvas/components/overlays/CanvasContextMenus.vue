<script setup lang="ts">
/* eslint-disable vue/custom-event-name-casing */
import { computed, ref, watch } from 'vue'
import { t } from '@/locales'

const props = defineProps<{
  menuVisible: boolean
  menuPos: { x: number; y: number } | null
  nodeMenuVisible: boolean
  nodeMenuPos: { x: number; y: number } | null
  nodeMenuNodeType?: string | null
  connectMenuVisible: boolean
  connectMenuPos: { x: number; y: number } | null
  connectMenuOptions: Array<{ type: string; label: string }>
  connectExistingTargets: Array<{ id: string; preview?: string; locked?: boolean }>
  connectingFrom: { handle?: string } | null
  connectFromSnapshot: { handle?: string } | null
  canSaveToAssets?: boolean
  canUndo?: boolean
  canRedo?: boolean
}>()

const emit = defineEmits<{
  (e: 'close-menu'): void
  (e: 'close-node-menu'): void
  (e: 'close-connect-menu'): void
  (e: 'add-text'): void
  (e: 'add-image'): void
  (e: 'add-video'): void
  (e: 'add-audio'): void
  (e: 'add-note'): void
  (e: 'add-comment'): void
  (e: 'open-asset-manager'): void
  (e: 'open-upload-assets'): void
  (e: 'save-to-my-assets'): void
  (e: 'undo'): void
  (e: 'redo'): void
  (e: 'paste-canvas'): void
  (e: 'copy-node'): void
  (e: 'paste-node'): void
  (e: 'duplicate-node'): void
  (e: 'select-from-asset'): void
  (e: 'open-image-angle'): void
  (e: 'set-as-cover'): void
  (e: 'delete-node'): void
  (e: 'connect-existing', id: string): void
  (e: 'create-from-connect-menu', type: string): void
}>()

type MenuAction =
  | 'add-node'
  | 'upload'
  | 'save-assets'
  | 'asset-create'
  | 'note'
  | 'comment'
  | 'undo'
  | 'redo'
  | 'paste'

type NodeAction = 'text' | 'image' | 'video' | 'audio'
interface NodeMenuItem {
  action: NodeAction
  label: string
  icon: string
  emit: 'add-text' | 'add-image' | 'add-video' | 'add-audio'
}

interface PrimaryMenuItem {
  action: MenuAction
  label: string
  icon: string
  hasFlyout?: boolean
  shortcut?: string
  disabled?: boolean
}

const menuMode = ref<'main' | 'nodes'>('main')

const menuStyle = computed(() => {
  const x = props.menuPos?.x || 0
  const y = props.menuPos?.y || 0
  const width = 240
  const height = menuMode.value === 'main' ? 416 : 238
  const maxX = typeof window === 'undefined' ? x : Math.max(8, window.innerWidth - width - 8)
  const maxY = typeof window === 'undefined' ? y : Math.max(8, window.innerHeight - height - 8)
  return {
    left: `${Math.min(x, maxX)}px`,
    top: `${Math.min(y, maxY)}px`,
  }
})

const nodeItems = computed(() => [
  { action: 'text' as NodeAction, label: t('canvas.leftToolbar.textNode'), icon: 'tabler:menu-2', emit: 'add-text' as const },
  { action: 'image' as NodeAction, label: t('canvas.leftToolbar.imageNode'), icon: 'tabler:photo', emit: 'add-image' as const },
  { action: 'video' as NodeAction, label: t('canvas.leftToolbar.videoNode'), icon: 'tabler:video', emit: 'add-video' as const },
  { action: 'audio' as NodeAction, label: t('canvas.leftToolbar.audioNode'), icon: 'mdi:music-note-outline', emit: 'add-audio' as const },
])

const primaryGroups = computed<PrimaryMenuItem[][]>(() => [
  [
    { action: 'add-node' as MenuAction, label: t('canvas.leftToolbar.addNode'), icon: 'tabler:plus', hasFlyout: true },
    { action: 'upload' as MenuAction, label: t('canvas.leftToolbar.upload'), icon: 'tabler:upload' },
    { action: 'save-assets' as MenuAction, label: t('canvas.leftToolbar.saveToMyAssets'), icon: 'tabler:bookmark', disabled: !props.canSaveToAssets },
    { action: 'asset-create' as MenuAction, label: t('canvas.leftToolbar.createFromAsset'), icon: 'tabler:folder-plus' },
    { action: 'note' as MenuAction, label: t('canvas.leftToolbar.newNote'), icon: 'tabler:note' },
    { action: 'comment' as MenuAction, label: t('canvas.leftToolbar.addComment'), icon: 'tabler:message-circle' },
  ],
  [
    { action: 'undo' as MenuAction, label: t('canvas.leftToolbar.undo'), icon: 'tabler:arrow-back-up', shortcut: '⌘Z', disabled: !props.canUndo },
    { action: 'redo' as MenuAction, label: t('canvas.leftToolbar.redo'), icon: 'tabler:arrow-forward-up', shortcut: '⇧⌘Z', disabled: !props.canRedo },
  ],
  [
    { action: 'paste' as MenuAction, label: t('canvas.leftToolbar.paste'), icon: 'tabler:clipboard', shortcut: '⌘V' },
  ],
])

function runPrimary(action: MenuAction, disabled?: boolean) {
  if (disabled)
    return

  if (action === 'add-node') {
    menuMode.value = 'nodes'
    return
  }

  switch (action) {
    case 'upload':
      emit('open-upload-assets')
      break
    case 'save-assets':
      emit('save-to-my-assets')
      break
    case 'asset-create':
      emit('open-asset-manager')
      break
    case 'note':
      emit('add-note')
      break
    case 'comment':
      emit('add-comment')
      break
    case 'undo':
      emit('undo')
      break
    case 'redo':
      emit('redo')
      break
    case 'paste':
      emit('paste-canvas')
      break
  }
  emit('close-menu')
}

function runNodeAction(item: NodeMenuItem) {
  switch (item.emit) {
    case 'add-text':
      emit('add-text')
      break
    case 'add-image':
      emit('add-image')
      break
    case 'add-video':
      emit('add-video')
      break
    case 'add-audio':
      emit('add-audio')
      break
  }
  emit('close-menu')
}

watch(() => props.menuVisible, () => {
  menuMode.value = 'main'
})
</script>

<template>
  <template v-if="props.menuVisible">
    <div
      class="context-menu canvas-menu fixed z-[500]"
      :style="menuStyle"
    >
      <template v-if="menuMode === 'main'">
        <template v-for="(group, groupIndex) in primaryGroups" :key="groupIndex">
          <div v-if="groupIndex > 0" :key="`divider-${groupIndex}`" class="canvas-menu-divider" />
          <button
            v-for="item in group"
            :key="item.action"
            type="button"
            class="canvas-menu-item"
            :class="{ 'is-disabled': item.disabled }"
            :disabled="!!item.disabled"
            @click.stop="runPrimary(item.action, item.disabled)"
          >
            <span class="canvas-menu-icon"><SvgIcon :icon="item.icon" /></span>
            <span class="canvas-menu-label">{{ item.label }}</span>
            <span v-if="item.shortcut" class="canvas-menu-shortcut">{{ item.shortcut }}</span>
            <SvgIcon v-if="item.hasFlyout" icon="tabler:chevron-right" class="canvas-menu-chevron" />
          </button>
        </template>
      </template>

      <template v-else>
        <button type="button" class="canvas-menu-item canvas-menu-back" @click.stop="menuMode = 'main'">
          <span class="canvas-menu-icon"><SvgIcon icon="tabler:chevron-left" /></span>
          <span class="canvas-menu-label">{{ t('canvas.leftToolbar.addNode') }}</span>
        </button>
        <div class="canvas-menu-divider" />
        <button
          v-for="item in nodeItems"
          :key="item.action"
          type="button"
          class="canvas-menu-item"
          @click.stop="runNodeAction(item)"
        >
          <span class="canvas-menu-icon"><SvgIcon :icon="item.icon" /></span>
          <span class="canvas-menu-label">{{ item.label }}</span>
        </button>
      </template>
    </div>
  </template>

  <div
    v-if="props.nodeMenuVisible"
    class="context-menu fixed z-[500] bg-white dark:bg-[#181818] border border-[#e5e7eb] dark:border-[#333] rounded-md shadow-xl overflow-hidden min-w-[100px]"
    :style="{ left: `${props.nodeMenuPos?.x || 0}px`, top: `${props.nodeMenuPos?.y || 0}px` }"
    @click="emit('close-node-menu')"
  >
    <div class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('copy-node')">{{ t('canvas.leftToolbar.copy') }}</div>
    <div class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('paste-node')">{{ t('canvas.leftToolbar.paste') }}</div>
    <div class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('duplicate-node')">{{ t('canvas.leftToolbar.duplicate') }}</div>
    <div class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('select-from-asset')">{{ t('canvas.leftToolbar.selectFromAsset') }}</div>
    <div v-if="props.nodeMenuNodeType === 'image'" class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('open-image-angle')">{{ t('canvas.nodes.multiAngleAdjust') }}</div>
    <div v-if="props.nodeMenuNodeType === 'image'" class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('set-as-cover')">{{ t('canvas.nodes.setAsCover') }}</div>
    <div class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('delete-node')">{{ t('canvas.leftToolbar.delete') }}</div>
  </div>

  <div
    v-if="props.connectMenuVisible && props.connectMenuPos"
    class="context-menu fixed z-[500] bg-white dark:bg-[#181818] border border-[#e5e7eb] dark:border-[#333] rounded-md shadow-xl overflow-hidden min-w-[260px] max-w-[420px]"
    :style="{ left: `${props.connectMenuPos.x}px`, top: `${props.connectMenuPos.y}px` }"
    @click="emit('close-connect-menu')"
  >
    <template v-if="(props.connectingFrom && props.connectingFrom.handle === 'target') || (props.connectFromSnapshot && props.connectFromSnapshot.handle === 'target')">
      <div class="grid grid-cols-3 gap-2 p-3 max-h-[260px] overflow-auto">
        <div
          v-for="t in props.connectExistingTargets"
          :key="t.id"
          class="relative rounded-md overflow-hidden border border-[#e5e7eb] dark:border-[#333] w-[110px] h-[110px]"
          :class="t.locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-md'"
          @click.stop="t.locked ? null : emit('connect-existing', t.id)"
        >
          <img v-if="t.preview" :src="t.preview" class="w-full h-full object-cover" />
        </div>
      </div>
    </template>
    <template v-else>
      <div v-for="item in props.connectMenuOptions" :key="item.type" class="menu-item px-3 py-2 cursor-pointer hover:bg-[#f5f5f5] dark:text-[#e5e7eb] dark:hover:bg-[#262626]" @click.stop="emit('create-from-connect-menu', item.type)">
        {{ item.label }}
      </div>
    </template>
  </div>
</template>

<style scoped>
.canvas-menu {
  width: 240px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 12px;
  background: rgba(23, 23, 23, 0.96);
  box-shadow: 0 18px 45px rgba(0, 0, 0, 0.34), 0 1px 0 rgba(255, 255, 255, 0.04) inset;
  color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(18px);
}

.canvas-menu-divider {
  height: 1px;
  margin: 6px 4px;
  background: rgba(255, 255, 255, 0.08);
}

.canvas-menu-item {
  display: flex;
  width: 100%;
  height: 42px;
  align-items: center;
  gap: 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  padding: 0 10px 0 8px;
  color: inherit;
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
  text-align: left;
  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;
}

.canvas-menu-item:hover,
.canvas-menu-item.is-active {
  background: rgba(255, 255, 255, 0.08);
}

.canvas-menu-back {
  color: rgba(255, 255, 255, 0.66);
}

.canvas-menu-item.is-disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.canvas-menu-icon {
  display: inline-flex;
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.76);
  font-size: 17px;
}

.canvas-menu-label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 520;
}

.canvas-menu-shortcut {
  flex: 0 0 auto;
  color: rgba(255, 255, 255, 0.38);
  font-size: 12px;
  font-weight: 500;
}

.canvas-menu-chevron {
  flex: 0 0 auto;
  color: rgba(255, 255, 255, 0.44);
  font-size: 16px;
}
</style>
