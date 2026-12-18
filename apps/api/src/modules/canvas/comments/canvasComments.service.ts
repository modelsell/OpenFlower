import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Request } from 'express';
import { CanvasCommentThreadEntity } from './canvasCommentThread.entity';
import { CanvasCommentEntity } from './canvasComment.entity';
import { CanvasService } from '../canvas.service';
import { UserEntity } from '../../user/user.entity';
import { CanvasCollabHub } from '../collabHub';

@Injectable()
export class CanvasCommentsService {
  constructor(
    @InjectRepository(CanvasCommentThreadEntity)
    private readonly threadRepo: Repository<CanvasCommentThreadEntity>,
    @InjectRepository(CanvasCommentEntity)
    private readonly commentRepo: Repository<CanvasCommentEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    private readonly canvasService: CanvasService,
  ) {}

  private async requireRead(req: Request, canvasId: string) {
    await this.canvasService.requireCommentRead(req.user?.id, canvasId, req.query?.share as string);
  }

  async createThread(req: Request, body: any) {
    const canvasId = String(body.canvasId || '');
    if (!canvasId) throw new HttpException('bad_request', HttpStatus.BAD_REQUEST);
    await this.canvasService.requireCanvasMember(req.user.id, canvasId);
    const x = Number(body.x || 0);
    const y = Number(body.y || 0);
    const nodeId = body.nodeId ? String(body.nodeId) : null;
    const obj = this.threadRepo.create({ canvasId, x, y, nodeId: nodeId as any, createdBy: req.user.id, resolved: 0 });
    const saved = await this.threadRepo.save(obj);
    try {
      CanvasCollabHub.broadcast(canvasId, {
        type: 'comment/thread:create',
        payload: { thread: saved, actor: { id: req.user.id } },
        time: Date.now(),
      });
    } catch {}
    return saved;
  }

  async listThreads(req: Request, params: any) {
    const canvasId = String(params.canvasId || '');
    if (!canvasId) throw new HttpException('bad_request', HttpStatus.BAD_REQUEST);
    await this.requireRead(req, canvasId);
    const threads = await this.threadRepo.find({ where: { canvasId } as any, order: { updatedAt: 'DESC' } as any });
    const ids = threads.map((t) => t.id);
    const comments = ids.length
      ? await this.commentRepo.createQueryBuilder('c').where('c.threadId IN (:...ids)', { ids }).orderBy('c.createdAt', 'DESC').getMany()
      : [];
    const counts: Record<number, number> = {};
    const latest: Record<number, any> = {};
    for (const c of comments) {
      counts[c.threadId] = (counts[c.threadId] || 0) + 1;
      if (!latest[c.threadId]) latest[c.threadId] = c;
    }
    const authorIds = Array.from(new Set(comments.map((c) => c.authorId)));
    const authors = authorIds.length ? await this.userRepo.find({ where: { id: In(authorIds) } }) : [];
    const amap: Record<number, any> = {};
    for (const a of authors) amap[a.id] = a;
    const rows = threads.map((t) => ({
      ...t,
      commentsCount: counts[t.id] || 0,
      latest: latest[t.id]
        ? {
            ...latest[t.id],
            author: {
              id: amap[latest[t.id].authorId]?.id,
              username: amap[latest[t.id].authorId]?.username,
              avatar: amap[latest[t.id].authorId]?.avatar,
            },
          }
        : undefined,
    }));
    return { rows };
  }

  async updateThread(req: Request, id: string, body: any) {
    const th = await this.threadRepo.findOne({ where: { id: Number(id) } as any });
    if (!th) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    await this.canvasService.requireCanvasMember(req.user.id, th.canvasId);
    if (body.x !== undefined) th.x = Number(body.x || 0);
    if (body.y !== undefined) th.y = Number(body.y || 0);
    if (body.resolved !== undefined) th.resolved = body.resolved ? 1 : 0;
    const saved = await this.threadRepo.save(th);
    try {
      CanvasCollabHub.broadcast(th.canvasId, {
        type: 'comment/thread:update',
        payload: { thread: saved, actor: { id: req.user.id } },
        time: Date.now(),
      });
    } catch {}
    return saved;
  }

  async deleteThread(req: Request, id: string) {
    const th = await this.threadRepo.findOne({ where: { id: Number(id) } as any });
    if (!th) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    await this.canvasService.requireCanvasMember(req.user.id, th.canvasId);
    await this.threadRepo.softDelete({ id: th.id } as any);
    await this.commentRepo.softDelete({ threadId: th.id } as any);
    try {
      CanvasCollabHub.broadcast(th.canvasId, {
        type: 'comment/thread:delete',
        payload: { thread: th, actor: { id: req.user.id } },
        time: Date.now(),
      });
    } catch {}
    return { ok: true };
  }

  async listCommentsByCanvas(req: Request, params: any) {
    const canvasId = String(params.canvasId || '');
    if (!canvasId) throw new HttpException('bad_request', HttpStatus.BAD_REQUEST);
    await this.requireRead(req, canvasId);
    const threads = await this.threadRepo.find({ where: { canvasId } as any });
    const ids = threads.map((t) => t.id);
    const comments = ids.length ? await this.commentRepo.find({ where: { threadId: In(ids) } }) : [];
    const authorIds = Array.from(new Set(comments.map((c) => c.authorId)));
    const authors = authorIds.length ? await this.userRepo.find({ where: { id: In(authorIds) } }) : [];
    const amap: Record<number, any> = {};
    for (const a of authors) amap[a.id] = a;
    const enriched = comments.map((c) => ({
      ...c,
      author: { id: amap[c.authorId]?.id, username: amap[c.authorId]?.username, avatar: amap[c.authorId]?.avatar },
    }));
    return { threads, comments: enriched };
  }

  async listComments(req: Request, id: string) {
    const th = await this.threadRepo.findOne({ where: { id: Number(id) } as any });
    if (!th) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    await this.requireRead(req, th.canvasId);
    const list = await this.commentRepo.find({ where: { threadId: th.id } as any, order: { createdAt: 'ASC' } as any });
    const authorIds = Array.from(new Set(list.map((c) => c.authorId)));
    const authors = authorIds.length ? await this.userRepo.find({ where: { id: In(authorIds) } }) : [];
    const amap: Record<number, any> = {};
    for (const a of authors) amap[a.id] = a;
    const rows = list.map((c) => ({
      ...c,
      author: { id: amap[c.authorId]?.id, username: amap[c.authorId]?.username, avatar: amap[c.authorId]?.avatar },
    }));
    return { rows };
  }

  async createComment(req: Request, body: any) {
    const threadId = Number(body.threadId);
    if (!threadId) throw new HttpException('bad_request', HttpStatus.BAD_REQUEST);
    const th = await this.threadRepo.findOne({ where: { id: threadId } as any });
    if (!th) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    await this.canvasService.requireCanvasMember(req.user.id, th.canvasId);
    const obj = this.commentRepo.create({
      threadId,
      authorId: req.user.id,
      content: String(body.content || ''),
      mentions: body.mentions || null,
      replyToCommentId: body.replyToCommentId ? Number(body.replyToCommentId) : null,
    });
    const saved = await this.commentRepo.save(obj);
    try {
      CanvasCollabHub.broadcast(th.canvasId, {
        type: 'comment/item:create',
        payload: { comment: saved, actor: { id: req.user.id } },
        time: Date.now(),
      });
    } catch {}
    return saved;
  }

  async updateComment(req: Request, id: string, body: any) {
    const it = await this.commentRepo.findOne({ where: { id: Number(id) } as any });
    if (!it) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    if (it.authorId !== req.user.id) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    const th = await this.threadRepo.findOne({ where: { id: it.threadId } as any });
    if (!th) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    await this.canvasService.requireCanvasMember(req.user.id, th.canvasId);
    if (body.content !== undefined) it.content = String(body.content || '');
    if (body.mentions !== undefined) it.mentions = body.mentions || null;
    const saved = await this.commentRepo.save(it);
    try {
      CanvasCollabHub.broadcast(th.canvasId, {
        type: 'comment/item:update',
        payload: { comment: saved, actor: { id: req.user.id } },
        time: Date.now(),
      });
    } catch {}
    return saved;
  }

  async deleteComment(req: Request, id: string) {
    const it = await this.commentRepo.findOne({ where: { id: Number(id) } as any });
    if (!it) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    if (it.authorId !== req.user.id) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    const th = await this.threadRepo.findOne({ where: { id: it.threadId } as any });
    if (!th) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    await this.canvasService.requireCanvasMember(req.user.id, th.canvasId);
    await this.commentRepo.softDelete({ id: it.id } as any);
    try {
      CanvasCollabHub.broadcast(th.canvasId, { type: 'comment/item:delete', payload: { comment: it, actor: { id: req.user.id } }, time: Date.now() });
    } catch {}
    return { ok: true };
  }
}
