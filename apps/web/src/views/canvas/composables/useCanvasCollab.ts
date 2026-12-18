import type { useYjsCollab } from './useYjsCollab'

type CollabApi = ReturnType<typeof useYjsCollab>

export function useCanvasCollab(args: { collab: CollabApi }) {
  function safeSendCanvasCollabEvent(type: string, payload: any) {
    return args.collab.safeSend(type as any, payload)
  }

  return {
    safeSendCanvasCollabEvent,
  }
}
