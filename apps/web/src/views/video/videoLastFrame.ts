export function normalizeVideoLastFrameUrl(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const value = raw.trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? value : ''
  } catch {
    return ''
  }
}

export async function downloadVideoLastFrame(raw: unknown): Promise<void> {
  const source = normalizeVideoLastFrameUrl(raw)
  if (!source) return
  const link = document.createElement('a')
  const extension = new URL(source).pathname.match(/\.(png|jpe?g|webp|gif|bmp)$/i)?.[1] || 'png'
  link.download = `video-last-frame.${extension}`
  try {
    const response = await fetch(source)
    if (!response.ok) throw new Error('下载失败')
    const url = URL.createObjectURL(await response.blob())
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    // Follow the existing video download behavior when cross-origin fetching is unavailable.
    link.href = source
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
}
