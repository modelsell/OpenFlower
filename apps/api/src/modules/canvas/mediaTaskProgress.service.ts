import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Request, Response } from 'express';
import { setTimeout as delay } from 'timers/promises';
import { CanvasService } from './canvas.service';
import { RedisCacheService } from '../redisCache/redisCache.service';

type MediaTask = { userId: number; canvasId?: string };
type ProgressEvent = { state: string; [key: string]: unknown };

@Injectable()
export class MediaTaskProgressService {
  constructor(private readonly canvas: CanvasService, private readonly sessions: RedisCacheService) {}

  async requireReader(userId: number, task?: MediaTask) {
    if (!userId || !task) throw new NotFoundException('任务不可用');
    if (Number(task.userId) === userId) return;
    if (task.canvasId) {
      try {
        await this.canvas.requireCanvasMember(userId, task.canvasId);
        return;
      } catch {}
    }
    throw new NotFoundException('任务不可用');
  }

  async stream<T extends MediaTask>(req: Request, res: Response, id: number, load: () => Promise<T>,
    progress: (task: T, requireOwner: () => Promise<void>) => Promise<ProgressEvent>, interval: number) {
    if (!Number.isSafeInteger(id) || id <= 0) throw new NotFoundException('任务不可用');
    const { id: userId, exp } = req.user as { id: number; exp?: number };
    const token = req.headers.authorization?.slice('Bearer '.length);
    const abort = new AbortController();
    const authorize = async () => {
      if (abort.signal.aborted || !exp || Date.now() >= exp * 1000) throw new UnauthorizedException();
      await this.sessions.checkTokenAuth(token, { user: { id: userId } });
      const task = await load();
      await this.requireReader(userId, task);
      if (abort.signal.aborted) throw new UnauthorizedException();
      return task;
    };
    const requireOwner = async () => {
      if (Number((await authorize()).userId) !== userId) throw new NotFoundException('任务不可用');
    };
    const stop = () => abort.abort();
    const deny = () => {
      if (!abort.signal.aborted && res.headersSent && !res.writableEnded) {
        res.write('event: denied\ndata: {}\n\n');
        res.end();
      }
      stop();
    };
    res.once('close', stop);
    let heartbeat: NodeJS.Timeout;
    try {
      let task = await authorize();
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no' });
      res.flushHeaders();
      const started = Date.now();
      heartbeat = setInterval(async () => {
        try {
          await authorize();
          if (!abort.signal.aborted) res.write(': ping\n\n');
        } catch { deny(); }
      }, 15000);
      while (!abort.signal.aborted) {
        const payload = await progress(task, requireOwner);
        await authorize();
        const timedOut = Date.now() - started >= 20 * 60 * 1000 && payload.state === 'processing';
        const event = timedOut ? { state: 'failed', message: 'timeout' } : payload;
        if (event.state !== 'processing') res.write('event: end\n');
        res.write('data: ' + JSON.stringify({ id: String(id), ...event }) + '\n\n');
        if (event.state !== 'processing') break;
        await delay(interval, undefined, { signal: abort.signal });
        task = await authorize();
      }
    } catch (error) {
      if (!res.headersSent && !abort.signal.aborted) throw error;
      if (error instanceof UnauthorizedException || error instanceof NotFoundException ||
          (typeof error?.getStatus === 'function' && [401, 403, 404].includes(error.getStatus()))) deny();
    } finally {
      if (heartbeat) clearInterval(heartbeat);
      stop();
      res.off('close', stop);
      if (res.headersSent && !res.writableEnded) res.end();
    }
  }
}
