export type CanvasVisibilityNode = {
  id?: string
  hidden?: boolean
  data?: {
    ui?: {
      isHidden?: boolean
      [key: string]: any
    }
    [key: string]: any
  }
  [key: string]: any
}

export function isBusinessHiddenCanvasNode(externalNode: CanvasVisibilityNode | null | undefined, flowNode: CanvasVisibilityNode | null | undefined) {
  if (!externalNode && !flowNode) return true
  return !!externalNode?.hidden || !!flowNode?.hidden || !!externalNode?.data?.ui?.isHidden || !!flowNode?.data?.ui?.isHidden
}

export function recoverCanvasNodeVisibility(args: {
  nodeEl: HTMLElement
  externalNode?: CanvasVisibilityNode | null
  flowNode?: CanvasVisibilityNode | null
  getComputedStyle?: (el: HTMLElement) => CSSStyleDeclaration
}) {
  const { nodeEl, externalNode, flowNode } = args
  if (isBusinessHiddenCanvasNode(externalNode, flowNode)) return false
  const readComputedStyle = args.getComputedStyle || window.getComputedStyle
  let style: CSSStyleDeclaration
  try { style = readComputedStyle(nodeEl) } catch { return false }
  if (style.visibility !== 'hidden') return false
  const rect = nodeEl.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  nodeEl.style.visibility = 'visible'
  return true
}
