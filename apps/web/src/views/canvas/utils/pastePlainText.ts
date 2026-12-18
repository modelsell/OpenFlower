export function pastePlainText(event: ClipboardEvent) {
  const target = event.currentTarget as HTMLElement | null
  const text = event.clipboardData?.getData('text/plain') || ''
  if (!target) return
  event.preventDefault()
  if (!text) return

  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0) return

  const range = selection.getRangeAt(0)
  if (!target.contains(range.commonAncestorContainer)) return

  range.deleteContents()
  const node = document.createTextNode(text)
  range.insertNode(node)
  range.setStartAfter(node)
  range.setEndAfter(node)
  selection.removeAllRanges()
  selection.addRange(range)

  target.dispatchEvent(new Event('input', { bubbles: true }))
}
