import { ref, type Ref } from 'vue'
import type { Node } from '@vue-flow/core'

export function useCanvasKeybindings(deps: {
  nodes: Ref<Node[]>
  undoCanvas: () => void
  redoCanvas: () => void
  copySelection: () => void
  copyNode: (id: string) => void
  deleteSelection: () => void
  deleteNode: (id: string) => void
  zoomIn: () => void
  zoomOut: () => void
  zoomTo: (v: number) => void
  message?: { success: (msg: string) => void } | null
}) {
  const spacePressed = ref(false)

  const onKeydownSpace = (e: KeyboardEvent) => { if (e.code === 'Space') spacePressed.value = true }
  const onKeyupSpace = (e: KeyboardEvent) => { if (e.code === 'Space') spacePressed.value = false }

  function isEditableTarget(e: KeyboardEvent) {
    try {
      const target = e.target as HTMLElement | null
      const active = document.activeElement as HTMLElement | null
      const el = target || active
      if (!el) return false
      const tag = String(el.tagName || '').toUpperCase()
      return tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        !!(el as any).isContentEditable ||
        !!el.closest('[contenteditable="true"]') ||
        !!el.closest('.n-input') ||
        !!el.closest('.n-input-wrapper')
    } catch {
      return false
    }
  }

  const onKeydownShortcuts = (e: KeyboardEvent) => {
    const isCmd = e.metaKey || e.ctrlKey
    const key = e.key.toLowerCase()
    if (isCmd && key === 'z' && !e.shiftKey) {
      if (isEditableTarget(e)) return
      e.preventDefault()
      try { deps.undoCanvas() } catch {}
    } else if (isCmd && (key === 'y' || (key === 'z' && e.shiftKey))) {
      if (isEditableTarget(e)) return
      e.preventDefault()
      try { deps.redoCanvas() } catch {}
    } else if (isCmd && (key === '=' || key === '+')) {
      e.preventDefault()
      deps.zoomIn()
    } else if (isCmd && (key === '-' || key === '_')) {
      e.preventDefault()
      deps.zoomOut()
    } else if (isCmd && key === '0') {
      e.preventDefault()
      deps.zoomTo(1)
    } else if (isCmd && key === 'c') {
      if (isEditableTarget(e)) return
      const selectedList: any[] = (deps.nodes.value as any[]).filter((n: any) => !!(n as any)?.selected)
      if (selectedList.length > 1) {
        e.preventDefault()
        deps.copySelection()
        try { deps.message?.success(`已复制${selectedList.length}个节点，可在不同画布里粘贴`) } catch {}
      } else {
        const selected = selectedList[0]
        if (selected && selected.id) {
          e.preventDefault()
          deps.copyNode(String(selected.id))
          try { deps.message?.success('复制成功，可在不同画布里粘贴') } catch {}
        }
      }
    } else if (key === 'delete' || key === 'backspace') {
      if (isEditableTarget(e)) return
      const selectedList: any[] = (deps.nodes.value as any[]).filter((n: any) => !!(n as any)?.selected)
      if (!selectedList.length) return
      e.preventDefault()
      if (selectedList.length > 1) {
        deps.deleteSelection()
      } else {
        const selected = selectedList[0]
        if (selected && selected.id) { deps.deleteNode(String(selected.id)) }
      }
    }
  }

  return { spacePressed, onKeydownSpace, onKeyupSpace, onKeydownShortcuts }
}
