<template>
  <Transition name="focus-menu">
    <div v-if="show" class="focus-result-menu" :style="menuStyle" @mousedown.stop @click.stop>

      <!-- 识别中 -->
      <div v-if="loading" class="menu-loading">
        <span class="loading-spinner"></span>
        <span>识别中...</span>
      </div>

      <!-- 已有结果：紧凑态 or 展开态 -->
      <template v-else-if="results.length">
        <!-- 紧凑态（默认）：显示当前选中项 + 展开按钮 -->
        <div v-if="!expanded" class="menu-compact" @click="expanded = true">
          <span class="compact-check">✦</span>
          <span class="compact-label">{{ autoSelected?.label }}</span>
          <span class="compact-expand">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
          <button class="compact-close" @click.stop="$emit('delete')">×</button>
        </div>

        <!-- 展开态：完整列表 -->
        <div v-else>
          <div class="menu-header">
            <span>✦ 选择元素</span>
            <button class="menu-close" @click="expanded = false">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="18 15 12 9 6 15"/></svg>
            </button>
          </div>
          <div class="menu-list">
            <button
              v-for="seg in results"
              :key="seg.id"
              class="menu-item"
              :class="{ active: seg.id === autoSelected?.id }"
              @click="switchTo(seg)"
            >
              <span v-if="seg.id === autoSelected?.id" class="item-check">✦</span>
              {{ seg.label }}
            </button>
          </div>
        </div>
      </template>

      <!-- 无结果 -->
      <div v-else class="menu-empty">
        <span>未识别到元素</span>
        <button class="menu-close" @click="$emit('close')">×</button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import type { FocusSegment } from '../../composables/useFocusEdit'

const props = defineProps<{
  show: boolean
  loading: boolean
  results: FocusSegment[]
  canvasX: number
  canvasY: number
}>()

const emit = defineEmits<{
  (e: 'select', seg: FocusSegment): void
  (e: 'switch', seg: FocusSegment): void
  (e: 'delete'): void
  (e: 'close'): void
}>()

const expanded = ref(false)
const autoSelected = ref<FocusSegment | null>(null)

// 结果加载完后仅仅在界面上高亮第一个结果，但不自动发射事件（由外部主动决定）
watch(
  () => props.results,
  (results) => {
    if (results.length > 0) {
      if (!autoSelected.value || !results.find(r => r.id === autoSelected.value?.id)) {
        autoSelected.value = results[0]
      }
      expanded.value = false
    }
  },
  { immediate: false },
)

// 重置状态：每次 show 变为 true 时重置展开態
watch(() => props.show, (v) => {
  if (!v) {
    expanded.value = false
    autoSelected.value = null
  }
})

function switchTo(seg: FocusSegment) {
  autoSelected.value = seg
  expanded.value = false
  emit('switch', seg)
}

const menuStyle = computed(() => ({
  left: `${props.canvasX + 12}px`,
  top: `${props.canvasY + 12}px`,
}))
</script>

<style scoped>
.focus-result-menu {
  position: absolute;
  z-index: 9999;
  min-width: 130px;
  background: rgba(15, 20, 35, 0.96);
  backdrop-filter: blur(20px) saturate(1.6);
  border: 1px solid rgba(99, 102, 241, 0.3);
  border-radius: 10px;
  box-shadow: 0 0 0 1px rgba(99,102,241,0.1), 0 12px 36px -8px rgba(0,0,0,0.7);
  overflow: hidden;
  color: white;
  pointer-events: auto;
}

/* ── 识别中 ── */
.menu-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 13px;
  font-size: 12px;
  color: #94a3b8;
}
.loading-spinner {
  width: 12px; height: 12px;
  border: 2px solid rgba(99,102,241,0.25);
  border-top-color: #818cf8;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ── 紧凑态 ── */
.menu-compact {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 8px 7px 11px;
  cursor: pointer;
  transition: background 0.15s;
}
.menu-compact:hover { background: rgba(99,102,241,0.1); }
.compact-check { font-size: 10px; color: #818cf8; flex-shrink: 0; }
.compact-label { font-size: 12.5px; font-weight: 500; color: #e0e7ff; flex: 1; white-space: nowrap; }
.compact-expand { color: #6366f1; flex-shrink: 0; display: flex; align-items: center; }
.compact-close {
  background: none; border: none; color: #475569; font-size: 14px;
  cursor: pointer; line-height: 1; padding: 0 2px; transition: color 0.15s; margin-left: 2px;
}
.compact-close:hover { color: #e2e8f0; }

/* ── 展开态 ── */
.menu-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 7px 10px 3px;
  font-size: 10.5px; font-weight: 600; color: #818cf8; letter-spacing: 0.3px;
}
.menu-close {
  background: none; border: none; color: #6366f1; cursor: pointer; line-height: 1; display: flex; align-items: center;
}
.menu-close:hover { color: #c7d2fe; }

.menu-list {
  padding: 2px 4px 5px;
  display: flex; flex-direction: column; gap: 1px;
}
.menu-item {
  background: transparent; border: none; text-align: left;
  padding: 6px 9px; font-size: 12.5px; color: #cbd5e1;
  border-radius: 6px; cursor: pointer; transition: all 0.12s ease;
  white-space: nowrap; display: flex; align-items: center; gap: 5px;
}
.menu-item:hover { background: rgba(99,102,241,0.15); color: #e0e7ff; transform: translateX(2px); }
.menu-item.active { color: #c7d2fe; background: rgba(99,102,241,0.12); }
.item-check { font-size: 9px; color: #818cf8; }

/* ── 无结果 ── */
.menu-empty {
  display: flex; align-items: center; justify-content: space-between;
  gap: 8px; padding: 10px 12px; font-size: 12px; color: #64748b;
}

/* ── Transition ── */
.focus-menu-enter-active,
.focus-menu-leave-active { transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1); }
.focus-menu-enter-from,
.focus-menu-leave-to { opacity: 0; transform: scale(0.9); transform-origin: top left; }
</style>
