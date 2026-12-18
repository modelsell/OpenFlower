import { Controller, Get, Post, Query, Body, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Request } from 'express';
import { CanvasService } from './canvas.service';
import { Response } from 'express';
import { CanvasCollabHub } from './collabHub';
import { CanvasSnapshotService } from './canvasSnapshot.service';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { CanvasAuditLogger } from './canvasAuditLogger';

@ApiTags('canvas')
@Controller('canvas')
export class CanvasController {
  constructor(private readonly service: CanvasService, private readonly snapshotService: CanvasSnapshotService, private readonly sessions: RedisCacheService) { }

  @Get('snapshots')
  @ApiOperation({ summary: '获取画布快照列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async listSnapshots(@Req() req: Request, @Query('canvasId') canvasId: string) {
    await this.service.requireCanvasMember(req.user.id, canvasId);
    return this.snapshotService.list(canvasId);
  }

  @Get('snapshot/detail')
  @ApiOperation({ summary: '获取快照详情' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getSnapshot(@Req() req: Request, @Query('id') id: number) {
    return this.snapshotService.getSnapshot(Number(id), (canvasId) => this.service.requireCanvasMember(req.user.id, canvasId));
  }

  @Post('create')
  @ApiOperation({ summary: '创建画布' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Req() req: Request, @Body() body: any) {
    return this.service.create(req, body);
  }

  @Get('list-by-project')
  @ApiOperation({ summary: '项目下画布列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  list(@Req() req: Request, @Query() params: any) {
    return this.service.listByProject(req, params);
  }

  @Get('list')
  @ApiOperation({ summary: '我的画布列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  listAll(@Req() req: Request, @Query() params: any) {
    return this.service.listAll(req, params);
  }

  @Get('admin/list')
  @ApiOperation({ summary: '管理员获取所有画布列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminList(@Query() params: any) {
    return this.service.adminList(params);
  }

  @Get('list-team')
  @ApiOperation({ summary: '团队画布列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  listTeam(@Req() req: Request, @Query() params: any) {
    return this.service.listByTeam(req, params);
  }

  @Get('list-shared-to-me')
  @ApiOperation({ summary: '与我共享的画布列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  listSharedToMe(@Req() req: Request, @Query() params: any) {
    return this.service.listSharedToMe(req, params);
  }

  @Get('detail')
  @ApiOperation({ summary: '画布详情' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  detail(@Req() req: Request, @Query() params: any) {
    return this.service.detail(req, params);
  }

  @Get('tasks/pending')
  @ApiOperation({ summary: '画布主生成任务 pending 恢复列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  pendingTasks(@Req() req: Request, @Query('canvasId') canvasId: string) {
    return this.service.pendingTasks(req, canvasId);
  }

  @Post('tasks/consume')
  @ApiOperation({ summary: '标记画布 pending 任务已恢复消费' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  consumePendingTask(@Req() req: Request, @Body() body: any) {
    return this.service.consumePendingTask(req, body);
  }

  @Post('quarantine/confirm')
  @ApiOperation({ summary: '确认保存被隔离的画布状态为最新版本' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  confirmQuarantinedState(@Req() req: Request, @Body() body: any) {
    return this.service.confirmQuarantinedState(req, body);
  }

  @Get('quarantine/latest')
  @ApiOperation({ summary: '获取画布最近一次被隔离的待确认状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  latestQuarantinedState(@Req() req: Request, @Query('canvasId') canvasId: string) {
    return this.service.latestQuarantinedState(req, canvasId);
  }

  @Get('events')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '订阅画布服务端事件' })
  async events(@Req() req: Request, @Res() res: Response, @Query('canvasId') canvasId: string) {
    const cid = String(canvasId || '').trim();
    if (!cid) {
      res.status(400).end('canvasId_required');
      return;
    }
    try {
      await this.service.requireCanvasMember(req.user.id, cid);
    } catch {
      res.status(401).end('unauthorized');
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    try {
      (res as any).flushHeaders?.();
    } catch {}
    res.write(`event: ready\ndata: ${JSON.stringify({ ok: true, canvasId: cid, time: Date.now() })}\n\n`);
    CanvasCollabHub.subscribe(cid, res);
    const token = req.headers.authorization.slice('Bearer '.length);
    const session = req.user as { id: number; exp?: number };
    const heartbeat = setInterval(async () => {
      try {
        if (!session.exp || Date.now() >= session.exp * 1000) throw new Error('session-expired');
        await this.sessions.checkTokenAuth(token, { user: session });
        await this.service.requireCanvasMember(session.id, cid);
        res.write(`event: ping\ndata: ${JSON.stringify({ time: Date.now() })}\n\n`);
      } catch { res.end(); }
    }, 15000);
    res.once('close', () => {
      clearInterval(heartbeat);
      CanvasCollabHub.unsubscribe(cid, res);
      CanvasAuditLogger.write('canvas_events_unsubscribed', {
        canvasId: cid,
        listeners: CanvasCollabHub.listenerCount(cid),
        userId: (req as any)?.user?.id,
      });
      try {
        res.end();
      } catch {}
    });
    CanvasAuditLogger.write('canvas_events_subscribed', {
      canvasId: cid,
      listeners: CanvasCollabHub.listenerCount(cid),
      userId: (req as any)?.user?.id,
    });
    try {
      const latest: any = await this.service.latestQuarantinedState(req, cid);
      const q = latest?.quarantine || null;
      if (q?.quarantineId) {
        const event = {
          type: 'canvas/persist:quarantine',
          payload: {
            canvasId: cid,
            quarantineId: String(q.quarantineId || ''),
            reason: String(q.reason || 'quarantine'),
            details: q.details || { currentNodeCount: q.nodeCount, currentEdgeCount: q.edgeCount },
          },
          time: Date.now(),
        };
        res.write(`data: ${JSON.stringify(event)}\n\n`);
        CanvasAuditLogger.write('canvas_events_replay_quarantine', {
          canvasId: cid,
          quarantineId: String(q.quarantineId || ''),
          listeners: CanvasCollabHub.listenerCount(cid),
          userId: (req as any)?.user?.id,
        });
      }
    } catch (e) {
      CanvasAuditLogger.write('canvas_events_replay_failed', {
        canvasId: cid,
        reason: String((e as any)?.message || e || 'latest_quarantine_failed'),
        userId: (req as any)?.user?.id,
      });
    }

  }

  @Post('quarantine/dismiss')
  @ApiOperation({ summary: '忽略画布最近一次被隔离的待确认状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  dismissQuarantinedState(@Req() req: Request, @Body() body: any) {
    return this.service.dismissQuarantinedState(req, body);
  }

  @Post('quarantine/dev-trigger')
  @ApiOperation({ summary: '开发环境模拟画布隔离事件' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  devTriggerQuarantinedState(@Req() req: Request, @Body() body: any) {
    return this.service.devTriggerQuarantinedState(req, body);
  }

  @Get('public/detail')
  @ApiOperation({ summary: '画布详情-公开' })
  publicDetail(@Query() params: any) {
    return this.service.publicDetail(params);
  }

  @Get('explore/categories')
  @ApiOperation({ summary: '探索页分类列表' })
  exploreCategories() {
    return this.service.exploreCategories();
  }

  @Get('explore/showcase')
  @ApiOperation({ summary: '探索页精选列表（hero/feed）' })
  exploreShowcase(@Query() params: any) {
    return this.service.exploreShowcase(params);
  }

  @Get('explore/list')
  @ApiOperation({ summary: '探索页公开画布列表' })
  exploreList(@Query() params: any) {
    return this.service.exploreList(params);
  }

  @Post('clone')
  @ApiOperation({ summary: '克隆画布内容' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  clone(@Req() req: Request, @Body() body: any) {
    return this.service.clone(req, body);
  }

  @Post('update')
  @ApiOperation({ summary: '更新画布信息' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Req() req: Request, @Body() body: any) {
    return this.service.update(req, body);
  }

  @Post('delete')
  @ApiOperation({ summary: '删除画布（移入回收站）' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Req() req: Request, @Body() body: any) {
    return this.service.remove(req, body);
  }

  @Get('trash/list')
  @ApiOperation({ summary: '回收站画布列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  trashList(@Req() req: Request, @Query() params: any) {
    return this.service.trashList(req, params);
  }

  @Post('trash/restore')
  @ApiOperation({ summary: '恢复画布' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  trashRestore(@Req() req: Request, @Body() body: any) {
    return this.service.trashRestore(req, body);
  }

  @Post('trash/delete')
  @ApiOperation({ summary: '永久删除画布' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  trashPermanentDelete(@Req() req: Request, @Body() body: any) {
    return this.service.trashPermanentDelete(req, body);
  }

  @Post('share')
  @ApiOperation({ summary: '更新画布分享状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateShare(@Req() req: Request, @Body() body: any) {
    return this.service.updateShare(req, body);
  }

  @Get('share/info')
  @ApiOperation({ summary: '获取画布分享信息' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getShareInfo(@Req() req: Request, @Query() params: any) {
    return this.service.getShareInfo(req, params);
  }

  @Get('team/share-members')
  @ApiOperation({ summary: '获取团队共享成员状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getTeamShareMembers(@Req() req: Request, @Query() params: any) {
    return this.service.getTeamShareMembers(req, params);
  }

  @Post('team/share-members')
  @ApiOperation({ summary: '设置团队共享成员状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  setTeamShareMembers(@Req() req: Request, @Body() body: any) {
    return this.service.setTeamShareMembers(req, body);
  }

  @Post('team/share')
  @ApiOperation({ summary: '更新画布团队共享状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateTeamShare(@Req() req: Request, @Body() body: any) {
    return this.service.updateTeamShare(req, body);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Yjs协作指标' })
  metrics(@Res() res: Response) {
    try {
      const rooms = 0;
      const lines = [`# HELP yjs_rooms 当前Yjs房间数量`, `# TYPE yjs_rooms gauge`, `yjs_rooms ${rooms}`];
      res.setHeader('Content-Type', 'text/plain');
      res.send(lines.join('\n'));
    } catch {
      res.status(500).send('error');
    }
  }
}
