/**
 * 指数衰减伪进度管理器
 *
 * 目的：后端真实进度只有 1% 和 100% 两点，前端补一条平滑爬升曲线
 *      v(t) = initial + (cap - initial) * (1 - e^(-t/τ))
 * 在 cap（默认 90）处停下；任务真实完成时由调用方写入 progress=100 + isLoading=false。
 *
 * 用法：
 *   const fp = createFakeProgress({ onTick: (id, v) => updateNodeData(id, { progress: v }) })
 *   fp.start(id, { tau: 12 })       // 启动
 *   fp.bump(id, realProgress)       // 收到后端真实进度时合并（取 max）
 *   fp.stop(id)                     // 结束（完成 / 失败 / 取消）
 */

export interface FakeProgressOptions {
  tau?: number        // 时间常数（秒）。τ 越大爬升越慢。
  cap?: number        // 上限（0-100），到达后停止 tick
  initial?: number    // 初始值，立刻写入避免 0 闪动
  intervalMs?: number // 更新频率
}

interface State {
  timer: any
  startAt: number
  tau: number
  cap: number
  initial: number
  lastValue: number
}

export interface FakeProgressManager {
  start: (id: string, opts?: FakeProgressOptions) => void
  stop: (id: string) => void
  /** 合并真实进度，返回应当对外展示的最终值（max 并校准伪进度时钟） */
  bump: (id: string, real: number) => number
  has: (id: string) => boolean
  /** 获取当前伪进度值，用于在无真实进度时兜底（避免外部写入 undefined 导致闪烁） */
  getCurrentValue: (id: string) => number | undefined
}

export function createFakeProgress(deps: {
  onTick: (id: string, value: number) => void
}): FakeProgressManager {
  const states: Map<string, State> = new Map()

  function start(id: string, opts?: FakeProgressOptions) {
    if (!id) return
    stop(id)
    const tau = opts?.tau ?? 30
    const cap = Math.max(1, Math.min(99, opts?.cap ?? 90))
    const initial = Math.max(0, Math.min(cap, opts?.initial ?? 1))
    const intervalMs = Math.max(50, opts?.intervalMs ?? 250)
    const startAt = Date.now()
    const state: State = { timer: null, startAt, tau, cap, initial, lastValue: initial }
    state.timer = setInterval(() => {
      const elapsed = (Date.now() - state.startAt) / 1000
      const target = state.initial + (state.cap - state.initial) * (1 - Math.exp(-elapsed / state.tau))
      const v = Math.max(state.lastValue, Math.floor(target))
      if (v !== state.lastValue) {
        state.lastValue = v
        deps.onTick(id, v)
      }
      if (v >= state.cap) {
        try { clearInterval(state.timer) } catch {}
        state.timer = null
      }
    }, intervalMs)
    states.set(id, state)
    // 立即给一个初始值，避免显示空白
    deps.onTick(id, initial)
  }

  function stop(id: string) {
    const s = states.get(id)
    if (s?.timer) { try { clearInterval(s.timer) } catch {} }
    states.delete(id)
  }

  function bump(id: string, real: number): number {
    if (!isFinite(real) || real < 0) return getCurrentValue(id) ?? 0
    const s = states.get(id)
    if (!s) return real
    if (real <= s.lastValue) return s.lastValue
    s.lastValue = Math.min(s.cap, Math.floor(real))
    // 把当前真实值反推回时钟起点，避免下一帧又退回伪进度的低值
    if (s.cap > s.initial) {
      const ratio = Math.min(0.999, (s.lastValue - s.initial) / (s.cap - s.initial))
      if (ratio > 0) {
        const t = -s.tau * Math.log(1 - ratio)
        s.startAt = Date.now() - t * 1000
      }
    }
    return s.lastValue
  }

  function has(id: string) { return states.has(id) }
  function getCurrentValue(id: string) { return states.get(id)?.lastValue ?? undefined }

  return { start, stop, bump, has, getCurrentValue }
}
