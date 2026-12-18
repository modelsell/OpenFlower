/**
 * useFocusEdit v3 — 直连架构
 * ─────────────────────────────────────────────────────────────
 * 设计原则
 * 1. 全局单例状态（isPickingMode、activeSessions、selectedChips）
 * 2. ImageNode 直接调用本 composable，无须向上冒泡任何事件
 * 3. 与 index.vue 唯一的接触点：onChipAdded / onChipRemoved 回调注册
 *    ─ index.vue 调用 focusEdit.registerCallbacks() 注入能力
 *    ─ 任何地方调用 selectSegment / removeChip 都会自动触发该回调
 * ─────────────────────────────────────────────────────────────
 */
import { ref, readonly } from 'vue'
import { apiFocusSegment } from '@/api/focusSegment'

// ─── 类型 ────────────────────────────────────────────────────

export interface FocusSegment {
    id: string
    label: string
    maskUrl?: string
    /** Qwen3-VL 返回的千分位 bbox 坐标 [x1, y1, x2, y2]（0-1000），除以 10 得 CSS 百分比 */
    bbox?: [number, number, number, number]
}

export interface FocusChip {
    id: string
    label: string
    sourceNodeId: string
    sourceUrl: string
    maskUrl?: string
    /** 归一化坐标 [0,1] */
    point: { x: number; y: number }
    /** 方案H：保存全量备选结果（用于输入框面板中唤出替换菜单） */
    alternatives?: FocusSegment[]
    /** 原始的提线 ID，方便溯源或播放打点动画 */
    sessionId?: string
    /** Qwen3-VL 返回的千分位 bbox 坐标 [x1, y1, x2, y2]（0-1000），除以 10 得 CSS 百分比 */
    bbox?: [number, number, number, number]
}

export interface FocusSession {
    id: string
    nodeId: string
    point: { x: number; y: number }
    isExtracting: boolean
    results: FocusSegment[]
    showMenu: boolean
    selectedSegmentId?: string
}

// ─── 全局单例状态（模块级，保留跨组件实例共享）────────────────

const isPickingMode = ref(false)
const pickingSourceNodeId = ref<string | null>(null)
const activeSessions = ref<FocusSession[]>([])
const selectedChips = ref<FocusChip[]>([])

// 专门用于记录“本次拾取开启期间”新生成的 chip ids
const currentSessionNewChipIds = ref<Set<string>>(new Set())

let chipIdCounter = 0

// ─── 外部注入的业务回调（仅 index.vue 负责注册）────────────────
// 使用函数引用而非 ref，避免产生多余的响应式开销
let _onChipAdded: ((chip: FocusChip) => void) | null = null
let _onChipRemoved: ((chipId: string) => void) | null = null

// ─── Composable 入口 ─────────────────────────────────────────

export function useFocusEdit() {

    /** index.vue 在挂载后调用，注入 prompt 相关侧效 */
    function registerCallbacks(opts: {
        onChipAdded?: (chip: FocusChip) => void
        onChipRemoved?: (chipId: string) => void
    }) {
        if (opts.onChipAdded !== undefined) _onChipAdded = opts.onChipAdded
        if (opts.onChipRemoved !== undefined) _onChipRemoved = opts.onChipRemoved
    }

    // ── 拾取模式 ──────────────────────────────────────────────

    function enterPickingMode(sourceNodeId: string) {
        isPickingMode.value = true
        pickingSourceNodeId.value = sourceNodeId
        activeSessions.value = []
        currentSessionNewChipIds.value.clear()
    }

    function exitPickingMode() {
        isPickingMode.value = false
        pickingSourceNodeId.value = null
        activeSessions.value = []
        currentSessionNewChipIds.value.clear()
    }

    // ── 语义分割 ──────────────────────────────────────────────

    /**
     * 在图片上点击后触发语义分割（Mock）。
     * P3 阶段替换为真实 API 调用。
     */
    async function extractAtPoint(
        nodeId: string,
        imageUrl: string,
        relX: number,
        relY: number,
    ) {
        const session: FocusSession = {
            id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            nodeId,
            point: { x: relX, y: relY },
            isExtracting: true,
            results: [],
            showMenu: true,
        }
        activeSessions.value.push(session)

        try {
            // 调用后端 Florence-2 语义分割 API
            const apiRes = await apiFocusSegment({ imageUrl, relX, relY })
            const apiSegments = (apiRes as any)?.data?.segments || (apiRes as any)?.segments || []
            const results: FocusSegment[] = apiSegments.map((s: any) => ({
                id: s.id || `seg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                label: s.label,
                maskUrl: s.maskUrl,
                // 解析 Qwen3-VL 返回的千分位 bbox 坐标
                bbox: Array.isArray(s.bbox) && s.bbox.length === 4
                    ? s.bbox.map((v: number) => Math.max(0, Math.min(1000, Number(v)))) as [number, number, number, number]
                    : undefined,
            }))
            const s = activeSessions.value.find(s => s.id === session.id)
            if (s) {
                s.results = results
                s.isExtracting = false

                // 方案H: 终途降维打击。当结果返回后，不展示原地的重型 FocusResultMenu
                // 直接摘取第一个默认项，生成为全局 Chip，并将所有的备选项储存在 chip 内打入冷宫面板
                if (results.length > 0) {
                    selectSegment(results[0], nodeId, imageUrl, s.point, s.id, results)
                } else {
                    // 若无结果，则保留个空壳让用户稍后自己点叉，或者可以直接消失
                    // 这里我们选择让 session 消失
                    deleteSession(s.id)
                }
            }
        } catch (err) {
            console.error('[FocusEdit] 语义分割失败', err)
            const s = activeSessions.value.find(s => s.id === session.id)
            if (s) s.isExtracting = false
            deleteSession(session.id)
        }
    }

    // ── Chip 管理 ─────────────────────────────────────────────

    /**
     * 从识别结果中选择一个语义片段，生成 Chip 并触发 onChipAdded 回调。
     * ImageNode 直接调用，无须经过父组件。
     */
    function selectSegment(
        segment: FocusSegment,
        sourceNodeId: string,
        sourceUrl: string,
        point: { x: number; y: number },
        sessionId: string,
        alternatives?: FocusSegment[]
    ): FocusChip {
        const chip: FocusChip = {
            id: `fc_${++chipIdCounter}_${Date.now()}`,
            label: segment.label,
            sourceNodeId,
            sourceUrl,
            maskUrl: segment.maskUrl,
            bbox: segment.bbox,
            point,
            alternatives,
            sessionId
        }
        selectedChips.value.push(chip)
        currentSessionNewChipIds.value.add(chip.id)

        // 更新 session 的已选 id（用于旧的逻辑保留参考）
        const session = activeSessions.value.find(s => s.id === sessionId)
        if (session) session.selectedSegmentId = segment.id

        // 触发上层回调（更新 prompt 等）
        _onChipAdded?.(chip)

        // ✅ 不再立刻 splice 移除 session！而是保留它，让画布上的标记圆圈继续渲染着
        // 如果我们想隐藏它的菜单，只是设置不再展示
        if (session) session.showMenu = false

        return chip
    }

    /**
     * 方案 H：面板维度的替换逻辑。
     * 从底栏面板直接要求替换芯片数据（保持坐标和源图片ID一致，只换内容）。
     */
    function replaceChip(oldChipId: string, newSegment: FocusSegment) {
        const idx = selectedChips.value.findIndex(c => c.id === oldChipId)
        if (idx < 0) return

        const oldChip = selectedChips.value[idx]

        // 创建新片
        const newChip: FocusChip = {
            id: `fc_${++chipIdCounter}_${Date.now()}`,
            label: newSegment.label,
            sourceNodeId: oldChip.sourceNodeId,
            sourceUrl: oldChip.sourceUrl,
            maskUrl: newSegment.maskUrl,
            bbox: newSegment.bbox, // 【修复点】：同步提取备选项的 bbox
            point: oldChip.point,
            alternatives: oldChip.alternatives,
            sessionId: oldChip.sessionId
        }

        // 由于 index 里的持久层只会在 added / removed 时工作，这里我们需要原样触发一次删除和新增
        _onChipRemoved?.(oldChipId)

        // 我们改为原位替换，而不是 push 到末尾，这样界面上的标签顺序就不会改变
        selectedChips.value.splice(idx, 1, newChip)
        currentSessionNewChipIds.value.delete(oldChipId) // 删除旧的新增标记
        currentSessionNewChipIds.value.add(newChip.id)   // 为新元素打上“本轮新增”烙印，维持交互性

        // 挂载通知
        nextTick(() => {
            _onChipAdded?.(newChip)
        })

        return newChip
    }

    /**
     * 【已废除，遗留兼容】
     * 切换 session 内的选中片段（先移除旧 chip，再添加新的）。
     * ImageNode 曾经直接调用。
     */
    function switchSegment(
        segment: FocusSegment,
        sourceNodeId: string,
        sourceUrl: string,
        sessionId: string,
    ): FocusChip {
        // ... 此方法实际上在这个架构下降维打击后已经没人叫了，但为了保持老代码签名暂留空架子或兼容
        return selectSegment(segment, sourceNodeId, sourceUrl, {x:0.5, y:0.5}, sessionId)
    }

    function removeChip(chipId: string) {
        const idx = selectedChips.value.findIndex(c => c.id === chipId)
        if (idx >= 0) {
            selectedChips.value.splice(idx, 1)
            // 只有真找到了并在管理态中移除，才触发上层回调（同步删除 prompt 及持久层 focusRefs）
            // 阻断幽灵引发的循环倒灌风暴
            _onChipRemoved?.(chipId)
        }
    }

    function clearChips() {
        const ids = selectedChips.value.map(c => c.id)
        selectedChips.value = []
        ids.forEach(id => _onChipRemoved?.(id))
    }

    function closeResultMenu(sessionId: string) {
        const s = activeSessions.value.find(s => s.id === sessionId)
        if (s) s.showMenu = false
    }

    /**
     * 彻底删除一个会话（含圆圈标记），同时移除其已选中的 chip。
     */
    function deleteSession(sessionId: string) {
        const session = activeSessions.value.find(s => s.id === sessionId)
        if (session?.selectedSegmentId) {
            const chip = selectedChips.value.find(
                c => c.sourceNodeId === session.nodeId &&
                    c.label === session.results.find(r => r.id === session.selectedSegmentId)?.label
            )
            if (chip) removeChip(chip.id)
        }
        const idx = activeSessions.value.findIndex(s => s.id === sessionId)
        if (idx >= 0) activeSessions.value.splice(idx, 1)
    }


    return {
        // ── 只读状态 ──
        isPickingMode: readonly(isPickingMode),
        pickingSourceNodeId: readonly(pickingSourceNodeId),
        /** 活动会话（可写，供 v-for 直接读取响应式） */
        activeSessions,
        /** 已选 chip 列表（可写，供需要直/读的场景） */
        selectedChips,
        /** 本次拾取期间新生成的 chip Id 集合 */
        currentSessionNewChipIds,

        // ── 操作 ──
        registerCallbacks,
        enterPickingMode,
        exitPickingMode,
        extractAtPoint,
        selectSegment,
        switchSegment,
        replaceChip,
        removeChip,
        clearChips,
        closeResultMenu,
        deleteSession,
    }
}
