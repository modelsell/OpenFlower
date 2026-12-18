/**
 * useInpaintEdit — 局部重绘选区状态机 (v3 加持久化)
 * ─────────────────────────────────────────────────────────────
 * 与焦点编辑 (useFocusEdit) 完全对齐的「target / source 分离」模型：
 *   - target = active 生成节点（结果落点，由 ImagePanel 入口触发）
 *   - source = 用户在画布上另选的图片节点（被框选的源图）
 *
 * 持久化：通过 registerCallbacks(onAreaChanged / onAreaCleared) 让 index.vue
 *   把状态写到 target 节点的 data.inpaintState；切换 active 节点时 index.vue
 *   读出该节点的 inpaintState 用 hydrate() 静默回灌（不触发 callback,防循环）。
 *
 * 全局单例状态（模块级）
 *   - isPickingMode             : 当前是否处于框选拾取模式
 *   - pickingTargetNodeId       : 触发 picking 的 active 生成节点
 *   - selectedSourceNodeId      : 用户实际框选的源图片节点 id
 *   - selectedSourceUrl         : 上述源图 content URL
 *   - area / thumbnailDataUrl / sourceImageWidth / sourceImageHeight : 跟随 source
 *
 * 与 useFocusEdit 互斥（在 index.vue 中处理）。
 * ─────────────────────────────────────────────────────────────
 */
import { ref, readonly } from 'vue'

export interface InpaintArea {
  x: number
  y: number
  w: number
  h: number
}

/** 持久化到 node.data.inpaintState 的字段集合（不含 isPickingMode 等运行时态） */
export interface InpaintPersistedState {
  selectedSourceNodeId: string | null
  selectedSourceUrl: string | null
  area: InpaintArea | null
  thumbnailDataUrl: string | null
  sourceImageWidth: number
  sourceImageHeight: number
}

// ─── 全局单例状态（模块级）─────────────────────────────────────
const isPickingMode = ref(false)
const pickingTargetNodeId = ref<string | null>(null)
const selectedSourceNodeId = ref<string | null>(null)
const selectedSourceUrl = ref<string | null>(null)
const area = ref<InpaintArea | null>(null)
const thumbnailDataUrl = ref<string | null>(null)
const sourceImageWidth = ref(0)
const sourceImageHeight = ref(0)

// ─── 外部注入的持久化回调（仅 index.vue 注册） ─────────────────
let _onAreaChanged: ((targetNodeId: string, state: InpaintPersistedState) => void) | null = null
let _onAreaCleared: ((targetNodeId: string) => void) | null = null

export function useInpaintEdit() {
  /** index.vue 在挂载后调用，注入持久化回调 */
  function registerCallbacks(opts: {
    onAreaChanged?: (targetNodeId: string, state: InpaintPersistedState) => void
    onAreaCleared?: (targetNodeId: string) => void
  }) {
    if (opts.onAreaChanged !== undefined) _onAreaChanged = opts.onAreaChanged
    if (opts.onAreaCleared !== undefined) _onAreaCleared = opts.onAreaCleared
  }

  function enterPickingMode(targetNodeId: string) {
    isPickingMode.value = true
    pickingTargetNodeId.value = targetNodeId
    // 不清空 source/area —— 允许用户重新框
  }

  function exitPickingMode() {
    isPickingMode.value = false
    // 注意：保留 selectedSource / area，picking 退出 ≠ 取消选区
  }

  /** 用户在某个非 target 节点上完成拖框后调用 */
  function setSource(
    sourceNodeId: string,
    sourceUrl: string,
    a: InpaintArea,
    thumb: string,
    imgW: number,
    imgH: number,
  ) {
    selectedSourceNodeId.value = sourceNodeId
    selectedSourceUrl.value = sourceUrl
    area.value = a
    thumbnailDataUrl.value = thumb
    sourceImageWidth.value = imgW
    sourceImageHeight.value = imgH
    // 触发持久化回调
    const tid = pickingTargetNodeId.value
    if (tid && _onAreaChanged) {
      _onAreaChanged(tid, {
        selectedSourceNodeId: sourceNodeId,
        selectedSourceUrl: sourceUrl,
        area: a,
        thumbnailDataUrl: thumb,
        sourceImageWidth: imgW,
        sourceImageHeight: imgH,
      })
    }
  }

  function clearArea() {
    const tid = pickingTargetNodeId.value
    selectedSourceNodeId.value = null
    selectedSourceUrl.value = null
    area.value = null
    thumbnailDataUrl.value = null
    sourceImageWidth.value = 0
    sourceImageHeight.value = 0
    pickingTargetNodeId.value = null
    if (tid && _onAreaCleared) _onAreaCleared(tid)
  }

  /**
   * 静默回灌（切换 active 节点时由 index.vue 调用）：
   * 把 node.data.inpaintState 反序列化到模块状态,**不触发**持久化回调,防循环。
   */
  function hydrate(targetNodeId: string, state: InpaintPersistedState | null | undefined) {
    pickingTargetNodeId.value = targetNodeId
    if (state && state.area) {
      selectedSourceNodeId.value = state.selectedSourceNodeId || null
      selectedSourceUrl.value = state.selectedSourceUrl || null
      area.value = state.area
      thumbnailDataUrl.value = state.thumbnailDataUrl || null
      sourceImageWidth.value = state.sourceImageWidth || 0
      sourceImageHeight.value = state.sourceImageHeight || 0
    } else {
      selectedSourceNodeId.value = null
      selectedSourceUrl.value = null
      area.value = null
      thumbnailDataUrl.value = null
      sourceImageWidth.value = 0
      sourceImageHeight.value = 0
    }
  }

  return {
    // ── 只读状态 ──
    isPickingMode: readonly(isPickingMode),
    pickingTargetNodeId: readonly(pickingTargetNodeId),
    selectedSourceNodeId: readonly(selectedSourceNodeId),
    selectedSourceUrl: readonly(selectedSourceUrl),
    area: readonly(area),
    thumbnailDataUrl: readonly(thumbnailDataUrl),
    sourceImageWidth: readonly(sourceImageWidth),
    sourceImageHeight: readonly(sourceImageHeight),

    // ── 操作 ──
    registerCallbacks,
    enterPickingMode,
    exitPickingMode,
    setSource,
    clearArea,
    hydrate,
  }
}
