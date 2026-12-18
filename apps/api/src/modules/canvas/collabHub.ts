import { Response } from 'express';

type Listener = { res: Response };

export class CanvasCollabHub {
  private static rooms: Map<string, Set<Listener>> = new Map();
  private static viewers: Map<string, Map<string, { id: string; username?: string; avatar?: string; joinedAt: number }>> = new Map();

  static subscribe(canvasId: string, res: Response) {
    const key = String(canvasId || '');
    if (!this.rooms.has(key)) this.rooms.set(key, new Set());
    const set = this.rooms.get(key) as Set<Listener>;
    set.add({ res });
  }

  static unsubscribe(canvasId: string, res: Response) {
    const key = String(canvasId || '');
    const set = this.rooms.get(key);
    if (!set) return;
    for (const l of set) {
      if (l.res === res) {
        set.delete(l);
        break;
      }
    }
    if (set.size === 0) this.rooms.delete(key);
  }

  static broadcast(canvasId: string, data: any) {
    const key = String(canvasId || '');
    const set = this.rooms.get(key);
    if (!set || !set.size) return 0;
    const payload = `data: ${JSON.stringify(data)}\n\n`;
    let delivered = 0;
    for (const l of set) {
      try {
        l.res.write(payload);
        delivered += 1;
      } catch {}
    }
    return delivered;
  }

  static listenerCount(canvasId: string) {
    const key = String(canvasId || '');
    return this.rooms.get(key)?.size || 0;
  }

  static addViewer(canvasId: string, clientId: string, username?: string, avatar?: string) {
    const key = String(canvasId || '');
    if (!this.viewers.has(key)) this.viewers.set(key, new Map());
    const map = this.viewers.get(key) as Map<string, any>;
    map.set(String(clientId || ''), { id: String(clientId || ''), username, avatar, joinedAt: Date.now() });
  }

  static removeViewer(canvasId: string, clientId: string) {
    const key = String(canvasId || '');
    const map = this.viewers.get(key);
    if (!map) return;
    map.delete(String(clientId || ''));
  }

  static listViewers(canvasId: string) {
    const key = String(canvasId || '');
    const map = this.viewers.get(key);
    if (!map) return [];
    return Array.from(map.values());
  }
}
