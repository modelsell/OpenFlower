export interface SeedreamLayer {
  url: string
  z_index: number
  name?: string
  description?: string
  size?: string
  output_format?: string
  bounding_box?: { absolute?: number[]; normalized?: number[] }
}

function coordinates(value: unknown): number[] | undefined {
  if (!Array.isArray(value) || value.length !== 4 || !value.every(item => Number.isFinite(Number(item)))) return undefined
  return value.map(Number)
}

export function readSeedreamLayers(result: any): SeedreamLayer[] {
  const source = Array.isArray(result?.layers) && result.layers.length ? result.layers
    : Array.isArray(result?.imageUrls) ? result.imageUrls
      : Array.isArray(result?.images) ? result.images : []
  return source.flatMap((item: any) => {
    if (!item || typeof item !== 'object' || !Number.isInteger(item.z_index) || item.z_index < 0) return []
    try {
      const url = new URL(item.url)
      if (!['https:', 'http:'].includes(url.protocol)) return []
    } catch { return [] }
    const absolute = coordinates(item.bounding_box?.absolute)
    const normalized = coordinates(item.bounding_box?.normalized)
    return [{
      url: item.url,
      z_index: item.z_index,
      ...(typeof item.name === 'string' ? { name: item.name } : {}),
      ...(typeof item.description === 'string' ? { description: item.description } : {}),
      ...(typeof item.size === 'string' ? { size: item.size } : {}),
      ...(typeof item.output_format === 'string' ? { output_format: item.output_format } : {}),
      ...(absolute || normalized ? { bounding_box: { ...(absolute ? { absolute } : {}), ...(normalized ? { normalized } : {}) } } : {}),
    }]
  }).sort((a: SeedreamLayer, b: SeedreamLayer) => a.z_index - b.z_index)
}

/** Each output remains an independently editable image; metadata keeps the original stacking and placement. */
export function buildSeedreamLayerNodes(sourceNode: any, layers: SeedreamLayer[], runId: string): any[] {
  if (!layers.length || !sourceNode?.id || !runId) return []
  const prefix = `seedream-layers-${encodeURIComponent(sourceNode.id)}-${encodeURIComponent(runId)}`
  const columns = Math.min(4, layers.length)
  const padding = 32
  const gap = 24
  const cardWidth = 240
  const rowHeight = 320
  const origin = {
    x: Number(sourceNode.position?.x || 0) + (Number.parseFloat(sourceNode.style?.width) || cardWidth) + 80,
    y: Number(sourceNode.position?.y || 0),
  }
  const imageNodes = layers.map((layer, index) => ({
    id: `${prefix}-${index}`,
    type: 'image',
    position: { x: origin.x + padding + (index % columns) * (cardWidth + gap), y: origin.y + padding + Math.floor(index / columns) * rowHeight },
    style: { width: `${cardWidth}px` },
    data: {
      title: layer.name || (layer.z_index === 0 ? '底图' : `图层 ${layer.z_index}`),
      content: layer.url,
      contentImages: [layer.url],
      primaryIndex: 0,
      isObjectUrl: false,
      isLoading: false,
      progress: 100,
      error: null,
      seedreamLayer: { ...layer, sourceNodeId: sourceNode.id, sourceRunId: runId },
      imgGenInfo: { ...(sourceNode.data?.imgGenInfo || {}), layerDecomposition: false, background: 'opaque', referenceImages: [layer.url] },
    },
  }))
  return [{
    id: prefix,
    type: 'group',
    zIndex: -5,
    position: origin,
    style: {
      width: `${padding * 2 + columns * cardWidth + (columns - 1) * gap}px`,
      height: `${padding * 2 + Math.ceil(layers.length / columns) * rowHeight}px`,
      zIndex: -5,
      background: 'rgba(59, 130, 246, 0.08)',
      border: '1px solid rgba(59, 130, 246, 0.3)',
      borderRadius: '16px',
    },
    data: { title: 'Seedream 图层', members: imageNodes.map(node => node.id), sourceNodeId: sourceNode.id, sourceRunId: runId },
  }, ...imageNodes]
}
