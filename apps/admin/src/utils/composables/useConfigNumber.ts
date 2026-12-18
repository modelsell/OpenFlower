import { computed, type Ref } from 'vue'

// Configuration values may arrive as strings. A blank price must stay distinct from a free one.
export function useConfigNumber(value: Ref<string | number | null | undefined>) {
  return computed({
    get() {
      if (value.value == null || String(value.value).trim() === '') return undefined
      const parsed = Number(value.value)
      return Number.isFinite(parsed) ? parsed : undefined
    },
    set(next: number | null | undefined) {
      value.value = next == null ? '' : typeof value.value === 'string' ? String(next) : next
    },
  })
}
