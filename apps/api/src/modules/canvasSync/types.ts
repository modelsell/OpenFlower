export interface CanvasSnapshotV2 {
  version: number;
  stateB64: string;
  vectorB64?: string;
  createdAt: number;
}

export interface CanvasUpdateV2 {
  id: string;
  ts: number;
  clientId?: string;
  b64: string;
}

export interface CanvasMetaV2 {
  version: number;
  last_stream_id: string;
  updated_at: number;
}
