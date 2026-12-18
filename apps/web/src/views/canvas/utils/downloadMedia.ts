export type CanvasImageDownloadMeta = {
  title?: string
  prompt?: string
  isObjectUrl?: boolean
}

const IMAGE_MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/x-png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
}

function sanitizeFilenameBase(value: string) {
  const sanitized = String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return sanitized.length > 50 ? sanitized.slice(0, 50).trimEnd() : sanitized
}

function getUrlFilename(url: string) {
  try {
    const raw = new URL(url).pathname.split('/').filter(Boolean).pop() || ''
    return decodeURIComponent(raw || '')
  } catch {
    return ''
  }
}

function getUrlExtension(url: string) {
  if (url.startsWith('data:')) {
    const mime = url.slice(5, url.indexOf(';') >= 0 ? url.indexOf(';') : undefined).toLowerCase()
    return IMAGE_MIME_EXT[mime] || '.png'
  }

  const filename = getUrlFilename(url)
  const dot = filename.lastIndexOf('.')
  return dot >= 0 ? filename.slice(dot) : '.png'
}

function splitFilename(filename: string) {
  const dot = filename.lastIndexOf('.')
  if (dot > 0) return { base: filename.slice(0, dot), ext: filename.slice(dot) }
  return { base: filename || `image-${Date.now()}`, ext: '' }
}

async function detectImageExtFromBlob(blob: Blob): Promise<string> {
  const mimeExt = IMAGE_MIME_EXT[String(blob.type || '').split(';')[0].trim().toLowerCase()]
  if (mimeExt) return mimeExt

  try {
    const header = new Uint8Array(await blob.slice(0, 16).arrayBuffer())
    const hex = Array.from(header)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
    const ascii = String.fromCharCode(...header)
    if (
      hex.startsWith('89504E470D0A1A0A')
    ) return '.png'
    if (hex.startsWith('FFD8FF')) return '.jpg'
    if (
      ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP'
    ) return '.webp'
    if (ascii.startsWith('GIF')) return '.gif'
  } catch {}

  return ''
}

export async function alignImageFilenameWithBlob(filename: string, blob: Blob): Promise<string> {
  const ext = await detectImageExtFromBlob(blob)
  if (!ext) return filename
  const parts = splitFilename(filename)
  return `${parts.base}${ext}`
}

function replaceImageFilenameExtension(filename: string, ext: string) {
  const parts = splitFilename(filename)
  const nextExt = ext.startsWith('.') ? ext : `.${ext}`
  return `${parts.base}${nextExt}`
}

function buildImageFilename(url: string, meta?: CanvasImageDownloadMeta) {
  const prompt = sanitizeFilenameBase(meta?.prompt || '')
  if (prompt) return `${prompt}${getUrlExtension(url)}`

  const title = sanitizeFilenameBase(meta?.title || '')
  if (title) return title

  return getUrlFilename(url) || `image-${Date.now()}`
}

function clickDownload(href: string, filename: string, target?: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  if (target) a.target = target
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function openFallback(url: string, filename: string) {
  try {
    clickDownload(url, filename, '_blank')
  } catch {
    try { window.open(url, '_blank') } catch {}
  }
}

export async function downloadCanvasImage(url: string, meta?: CanvasImageDownloadMeta): Promise<void> {
  const src = String(url || '').trim()
  if (!src) return

  const filename = buildImageFilename(src, meta)
  try {
    const response = await fetch(src)
    if (!response.ok) {
      openFallback(src, filename)
      return
    }
    const blob = await response.blob()
    const detectedExt = await detectImageExtFromBlob(blob)
    const downloadName = detectedExt
      ? replaceImageFilenameExtension(filename, detectedExt)
      : filename

    const objectUrl = URL.createObjectURL(blob)
    clickDownload(objectUrl, downloadName)
    setTimeout(() => {
      try { URL.revokeObjectURL(objectUrl) } catch {}
    }, 1000)
  } catch {
    openFallback(src, filename)
  }
}
