import type { NodeCallbacks } from '../components/nodes/nodeTypes'

export type NodeCallbacksDeps = {
  updateNodeData: (id: string, patch: any) => void
  selectGroupOnly?: (id: string) => void
  updateNodeInternals?: (ids: string[]) => void
  safeSendCanvasCollabEvent: (event: string, payload: any) => void
  refreshDownstreamPrompts: (id: string, prevContent?: string, nextContent?: string) => void
  propagateImageToConnectedImages?: (id: string) => void
  getTextContent?: (id: string) => string
  openNoteColorMenu: (id: string) => void
  onTextFocus: (id: string) => void
  onTextBlur: (id: string) => void
  onConnectStart: NodeCallbacks['onConnectStart']
  onConnectStartLeft: NodeCallbacks['onConnectStartLeft']
  startEditTitle: (id: string) => void
  commitEditTitle: (id: string, e: FocusEvent) => void
  onUploadImage: (id: string, e: Event) => void
  onImageClick: (id: string, e?: MouseEvent) => void
  onMediaLoaded: (id: string) => void
  openImagePreview: (url: string | string[]) => void
  onImageSegment: (id: string) => void
  onImageUpscale: NodeCallbacks['onUpscale']
  onImageCrop: (id: string) => void
  onImageExpand: (id: string) => void
  onImageSplit: (id: string) => void
  onImageAngle: (id: string) => void
  onImageCollage: (id: string) => void
  onRemoveWatermark: (id: string) => void
  addActiveNodeContentToAssets: NodeCallbacks['onAddToAssets']
  onUploadVideo: (id: string, e: Event) => void
  onVideoLoaded: (id: string, e: Event) => void
  onVideoMouseEnter: (id: string) => void
  onVideoMouseLeave: (id: string) => void
  onVideoClick: (id: string, e?: MouseEvent) => void
  openVideoPreview: (payload: string | { id: string; url: string }) => void
  onVideoHd: (id: string, resolution: '720P' | '1080P') => void
  onSeedanceFinal?: (id: string) => void
  onSeedanceFinalRetry?: (id: string) => void
  setVideoEl: (id: string, el: HTMLVideoElement | null) => void
  onUploadAudio: (id: string, e: Event) => void
  resolveCommentNode: (nodeId: string, threadId: string) => void
  removeCommentNode: (nodeId: string) => void
  deleteNode: (id: string) => void
  runConnectedTextFromFileSource?: (id: string, type: 'image' | 'video' | 'music') => void
}

export function useNodeCallbacks(deps: NodeCallbacksDeps) {
  return {
    onNoteContent(id: string, v: string) {
      deps.updateNodeData(id, { content: v } as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id, patch: { data: { content: v } } }) } catch { }
    },
    onNoteColor(id: string, v: string) {
      deps.updateNodeData(id, { color: v } as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id, patch: { data: { color: v } } }) } catch { }
    },
    onTextContent(id: string, v: string) {
      const prev = deps.getTextContent ? deps.getTextContent(id) : undefined
      deps.updateNodeData(id, { content: v } as any)
      try { deps.safeSendCanvasCollabEvent('node_update', { id, patch: { data: { content: v } } }) } catch { }
      deps.refreshDownstreamPrompts(id, prev, v)
    },
    onNodePatch(id: string, patch: any, type?: 'image' | 'video' | 'music') {
      deps.updateNodeData(id, patch as any)
      try { deps.updateNodeInternals && deps.updateNodeInternals([id]) } catch { }
      try { deps.safeSendCanvasCollabEvent('node_update', { id, patch: { data: patch } }) } catch { }
      if (type === 'image' && patch && Object.prototype.hasOwnProperty.call(patch, 'content')) {
        try { deps.propagateImageToConnectedImages && deps.propagateImageToConnectedImages(id) } catch { }
      }
      if (type && deps.runConnectedTextFromFileSource) {
        try { deps.runConnectedTextFromFileSource(id, type) } catch { }
      }
    },
    onSelectGroup(id: string) {
      if (!deps.selectGroupOnly) return
      deps.selectGroupOnly(id)
    },
    onOpenNoteColorMenu: deps.openNoteColorMenu,
    onTextFocus: deps.onTextFocus,
    onTextBlur: deps.onTextBlur,
    onConnectStart: deps.onConnectStart,
    onConnectStartLeft: deps.onConnectStartLeft,
    onStartEditTitle: deps.startEditTitle,
    onCommitEditTitle: deps.commitEditTitle,
    onUploadImage: deps.onUploadImage,
    onImageClick: deps.onImageClick,
    onMediaLoaded: deps.onMediaLoaded,
    onPreviewImage: deps.openImagePreview,
    onSegment: deps.onImageSegment,
    onUpscale: deps.onImageUpscale,
    onCrop: deps.onImageCrop,
    onExpand: deps.onImageExpand,
    onSplit: deps.onImageSplit,
    onMultiAngle: deps.onImageAngle,
    onCollage: deps.onImageCollage,
    onRemoveWatermark: deps.onRemoveWatermark,
    onAddToAssets: deps.addActiveNodeContentToAssets,
    onUploadVideo: deps.onUploadVideo,
    onVideoLoaded: deps.onVideoLoaded,
    onVideoMouseEnter: deps.onVideoMouseEnter,
    onVideoMouseLeave: deps.onVideoMouseLeave,
    onVideoClick: deps.onVideoClick,
    onPreviewVideo: deps.openVideoPreview,
    onVideoHd: deps.onVideoHd,
    onSeedanceFinal: (id: string) => deps.onSeedanceFinal?.(id),
    onSeedanceFinalRetry: (id: string) => deps.onSeedanceFinalRetry?.(id),
    onSetVideoEl: deps.setVideoEl,
    onUploadAudio: deps.onUploadAudio,
    onResolveComment: deps.resolveCommentNode,
    onDeleteComment: deps.removeCommentNode,
    onDeleteNode: deps.deleteNode,
  }
}
