<script setup lang="ts">
import { computed } from 'vue'
import { NIcon, NPopover, NTooltip } from 'naive-ui'
import { t } from '@/locales'

type DistributeDirection = 'horizontal' | 'vertical'
interface GroupColorOption {
  bg: string
  borderColor: string
  label: string
}

const props = defineProps<{
  show: boolean
  position?: { x: number; y: number } | null
  isGroupSelection?: boolean
  groupBackground?: string
  canGroup?: boolean
  canUngroup?: boolean
  canDownload?: boolean
  canSaveAssets?: boolean
}>()

const emit = defineEmits<{
  (e: 'copy'): void
  (e: 'save-assets'): void
  (e: 'batch-download'): void
  (e: 'auto-layout'): void
  (e: 'distribute', direction: DistributeDirection): void
  (e: 'group'): void
  (e: 'ungroup'): void
  (e: 'groupColor', style: { backgroundColor: string; borderColor: string; borderWidth: string; borderStyle: string }): void
  (e: 'panel-click'): void
}>()

const groupColorOptions: GroupColorOption[] = [
  { bg: 'rgba(59, 130, 246, 0.08)', borderColor: 'rgba(59, 130, 246, 0.45)', label: 'Blue' },
  { bg: 'rgba(16, 185, 129, 0.10)', borderColor: 'rgba(16, 185, 129, 0.45)', label: 'Green' },
  { bg: 'rgba(234, 179, 8, 0.10)', borderColor: 'rgba(234, 179, 8, 0.50)', label: 'Amber' },
  { bg: 'rgba(244, 63, 94, 0.10)', borderColor: 'rgba(244, 63, 94, 0.45)', label: 'Rose' },
  { bg: 'rgba(139, 92, 246, 0.10)', borderColor: 'rgba(139, 92, 246, 0.45)', label: 'Violet' },
  { bg: 'rgba(148, 163, 184, 0.12)', borderColor: 'rgba(148, 163, 184, 0.45)', label: 'Gray' },
]

const toolbarStyle = computed(() => {
  if (!props.position)
    return {}

  return {
    left: `${Math.round(props.position.x)}px`,
    top: `${Math.round(props.position.y)}px`,
  }
})

const activeGroupBackground = computed(() => String(props.groupBackground || groupColorOptions[0].bg))

function isActiveGroupColor(option: GroupColorOption) {
  return String(option.bg) === activeGroupBackground.value
}

function selectGroupColor(option: GroupColorOption) {
  emit('groupColor', {
    backgroundColor: option.bg,
    borderColor: option.borderColor,
    borderWidth: '2px',
    borderStyle: 'solid',
  })
}
</script>

<template>
  <div
    v-if="props.show"
    class="fixed z-[101] pointer-events-auto flex items-center justify-center"
    :class="props.position ? '-translate-x-1/2' : 'bottom-6 left-1/2 -translate-x-1/2'"
    :style="toolbarStyle"
    @mousedown.stop
    @click.stop
  >
    <div
      class="bg-[#242424]/95 backdrop-blur-xl border border-white/10 text-white rounded-xl shadow-[0_18px_48px_rgba(0,0,0,0.38)] px-3 py-2 flex items-center gap-2 transition-all duration-200 cursor-default"
      @click="emit('panel-click')"
    >
      <NPopover v-if="props.isGroupSelection" trigger="hover" placement="top-start" :show-arrow="false" style="padding: 12px; background: #242424; border: 1px solid rgba(255,255,255,.12); border-radius: 8px;">
        <template #trigger>
          <button
            class="toolbar-color-trigger"
            :style="{ background: activeGroupBackground }"
            @click.stop
          />
        </template>
        <div class="toolbar-color-grid" @mousedown.stop @click.stop>
          <NTooltip v-for="option in groupColorOptions" :key="option.bg" trigger="hover" placement="top">
            <template #trigger>
              <button
                class="toolbar-color-swatch"
                :class="{ 'is-active': isActiveGroupColor(option) }"
                :style="{ background: option.bg }"
                @click="selectGroupColor(option)"
              />
            </template>
            {{ option.label }}
          </NTooltip>
        </div>
      </NPopover>

      <div v-if="props.isGroupSelection" class="w-px h-6 bg-white/10" />

      <NTooltip placement="bottom">
        <template #trigger>
          <button class="toolbar-action" @click="emit('auto-layout')">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="4" y="4" width="6" height="6" rx="1" />
                <rect x="14" y="4" width="6" height="6" rx="1" />
                <rect x="4" y="14" width="6" height="6" rx="1" />
                <rect x="14" y="14" width="6" height="6" rx="1" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.smartLayout') }}</span>
          </button>
        </template>
        {{ t('canvas.multiSelectToolbar.smartLayout') }}
      </NTooltip>

      <div class="w-px h-6 bg-white/10" />

      <NTooltip placement="bottom">
        <template #trigger>
          <button class="toolbar-action" :class="{ 'opacity-45 cursor-not-allowed': !props.canSaveAssets }" :disabled="!props.canSaveAssets" @click="emit('save-assets')">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 7v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7" />
                <path d="M3 7h18" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <path d="M12 11v6" />
                <path d="m9 14 3 3 3-3" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.saveAssets') }}</span>
          </button>
        </template>
        {{ t('canvas.multiSelectToolbar.saveAssets') }}
      </NTooltip>

      <NTooltip placement="bottom">
        <template #trigger>
          <button class="toolbar-action" @click="emit('copy')">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.copy') }}</span>
          </button>
        </template>
        {{ t('canvas.multiSelectToolbar.copy') }}
      </NTooltip>

      <NTooltip placement="bottom">
        <template #trigger>
          <button class="toolbar-action" :class="{ 'opacity-45 cursor-not-allowed': !props.canDownload }" :disabled="!props.canDownload" @click="emit('batch-download')">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.batchDownload') }}</span>
          </button>
        </template>
        {{ t('canvas.multiSelectToolbar.batchDownload') }}
      </NTooltip>

      <div class="w-px h-6 bg-white/10" />

      <NPopover trigger="hover" placement="bottom" :show-arrow="false" style="padding: 6px; background: #242424; border: 1px solid rgba(255,255,255,.1); border-radius: 8px;">
        <template #trigger>
          <button class="toolbar-action">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16" />
                <path d="M4 12h16" />
                <path d="M4 20h16" />
                <rect x="6" y="6" width="4" height="4" rx="1" />
                <rect x="14" y="14" width="4" height="4" rx="1" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.arrange') }}</span>
          </button>
        </template>
        <div class="toolbar-menu" @mousedown.stop @click.stop>
          <button class="toolbar-menu-item" @click="emit('distribute', 'horizontal')">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 6v12M20 6v12" />
                <rect x="7" y="10" width="3" height="4" rx="0.5" />
                <rect x="11" y="10" width="3" height="4" rx="0.5" />
                <rect x="15" y="10" width="3" height="4" rx="0.5" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.distributeHorizontal') }}</span>
          </button>
          <button class="toolbar-menu-item" @click="emit('distribute', 'vertical')">
            <NIcon size="16">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 4h12M6 20h12" />
                <rect x="10" y="7" width="4" height="3" rx="0.5" />
                <rect x="10" y="11" width="4" height="3" rx="0.5" />
                <rect x="10" y="15" width="4" height="3" rx="0.5" />
              </svg>
            </NIcon>
            <span>{{ t('canvas.multiSelectToolbar.distributeVertical') }}</span>
          </button>
        </div>
      </NPopover>

      <button
        v-if="props.canGroup || props.canUngroup"
        class="toolbar-action"
        @click="props.canUngroup ? emit('ungroup') : emit('group')"
      >
        <NIcon size="16">
          <svg v-if="props.canUngroup" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M8 8h8M8 12h8M8 16h8" />
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <rect x="7" y="7" width="4" height="4" rx="1" />
            <rect x="13" y="7" width="4" height="4" rx="1" />
            <rect x="7" y="13" width="4" height="4" rx="1" />
          </svg>
        </NIcon>
        <span>{{ props.canUngroup ? t('canvas.multiSelectToolbar.ungroup') : t('canvas.multiSelectToolbar.group') }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.toolbar-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.toolbar-action:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.toolbar-action:disabled {
  pointer-events: none;
}

.toolbar-icon-only {
  width: 32px;
  justify-content: center;
  padding: 0;
}

.toolbar-color-trigger {
  width: 24px;
  height: 24px;
  flex: 0 0 24px;
  border: 1px solid rgba(255, 255, 255, 0.38);
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.toolbar-color-trigger:hover {
  border-color: rgba(255, 255, 255, 0.72);
  transform: scale(1.04);
}

.toolbar-color-grid {
  display: grid;
  grid-template-columns: repeat(5, 28px);
  gap: 14px 20px;
  align-items: center;
}

.toolbar-color-swatch {
  width: 28px;
  height: 28px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.toolbar-color-swatch:hover,
.toolbar-color-swatch.is-active {
  border-color: rgba(0, 204, 255, 0.95);
  box-shadow: 0 0 0 2px rgba(0, 204, 255, 0.22);
  transform: scale(1.05);
}

.toolbar-menu {
  display: flex;
  min-width: 132px;
  flex-direction: column;
  gap: 2px;
  color: #fff;
}

.toolbar-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  line-height: 1;
  text-align: left;
  white-space: nowrap;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.toolbar-menu-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
</style>
