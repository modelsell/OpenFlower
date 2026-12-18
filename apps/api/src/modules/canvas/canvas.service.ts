import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Brackets, Not, IsNull } from 'typeorm';
import { Request } from 'express';
import { CanvasEntity } from './canvas.entity';
import { CanvasShareMemberEntity } from './canvasShareMember.entity';
import { CanvasShowcaseEntity } from './canvas_showcase.entity';
import { CanvasTagsEntity } from '../canvasTags/canvasTags.entity';
import { CanvasTagsService } from '../canvasTags/canvasTags.service';
import { TeamService } from '../team/team.service';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { UserBalanceService } from '../userBalance/userBalance.service';
import { TeamMemberEntity } from '../team/teamMember.entity';
import { UserEntity } from '../user/user.entity';
import { formatCreateOrUpdateDate } from '@/common/utils';
import { CanvasRedisSync } from '../canvasSync/redisStreams';
import { CanvasProjectEntity } from './canvasProject.entity';
import * as Y from 'yjs';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { lumaVideoEntity } from '../lumaVideo/entity/lumaVideo.entity';
import { seedanceTaskMetadata } from '../lumaVideo/common/seedanceDraft';
import { SunoEntity } from '../suno/suno.entity';
import { MidjourneyStatusEnum } from '@/common/constants/midjourney.constant';
import { CanvasSnapshotService } from './canvasSnapshot.service';
import { extractCanvasDocState } from './canvasDocHealth';
import { CanvasAuditLogger } from './canvasAuditLogger';
import { HocuspocusGateway } from './hocuspocus.gateway';
import { canAccessCanvasRecord } from './canvasCollabAuth';
import { CanvasCollabHub } from './collabHub';
import { createSafeLogger } from '@/common/utils/safeLogger';

const canvasPendingLogger = createSafeLogger('CanvasPending');

type CanvasPendingTaskStatus = 'pending' | 'processing' | 'success' | 'failed';
type CanvasPendingTaskType = 'image' | 'video' | 'music';
type CanvasPendingTaskRow = {
  type: CanvasPendingTaskType;
  dbId: string;
  taskId?: string;
  canvasId: string;
  canvasNodeId: string;
  status: CanvasPendingTaskStatus;
  result?: any;
  error?: string;
  updatedAt: string;
};

// 分类定义
const CANVAS_CATEGORIES = [
  { id: 'all', key: 'all', name: '全部' },
  { id: 'video', key: 'video', name: '视频' },
  { id: 'image', key: 'image', name: '图片' },
  { id: 'text', key: 'text', name: '文本' },
  { id: 'music', key: 'music', name: '音乐' },
  { id: 'workflow', key: 'workflow', name: '工作流' },
];

function genCanvasId() {
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  return `c_${ts}_${rand}`;
}

@Injectable()
export class CanvasService {
  constructor(
    @InjectRepository(CanvasEntity)
    private readonly repo: Repository<CanvasEntity>,
    @InjectRepository(CanvasShareMemberEntity)
    private readonly shareRepo: Repository<CanvasShareMemberEntity>,
    @InjectRepository(CanvasShowcaseEntity)
    private readonly showcaseRepo: Repository<CanvasShowcaseEntity>,
    @InjectRepository(TeamMemberEntity)
    private readonly memberRepo: Repository<TeamMemberEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(CanvasTagsEntity)
    private readonly tagsRepo: Repository<CanvasTagsEntity>,
    @InjectRepository(CanvasProjectEntity)
    private readonly projectRepo: Repository<CanvasProjectEntity>,
    @InjectRepository(MidjourneyEntity)
    private readonly midjourneyRepo: Repository<MidjourneyEntity>,
    @InjectRepository(lumaVideoEntity)
    private readonly lumaVideoRepo: Repository<lumaVideoEntity>,
    @InjectRepository(SunoEntity)
    private readonly sunoRepo: Repository<SunoEntity>,
    private readonly teamService: TeamService,
    private readonly userBalanceService: UserBalanceService,
    private readonly redis: RedisCacheService,
    private readonly redisSync: CanvasRedisSync,
    private readonly snapshotService: CanvasSnapshotService,
    private readonly canvasTagsService: CanvasTagsService,
    private readonly hocuspocusGateway: HocuspocusGateway,
  ) { }

  /**
   * 获取画布所属项目信息
   */
  private async getCanvasProject(canvas: CanvasEntity, userId: number, isTeamMember: boolean): Promise<{ id: number; name: string } | null> {
    if (!canvas.canvasProjectId) return null;
    try {
      const project = await this.projectRepo.findOne({
        where: { id: canvas.canvasProjectId },
        select: { id: true, name: true, userId: true, teamId: true, teamShareActive: true },
      });
      if (project && (project.userId === userId || (isTeamMember && project.teamId === canvas.teamId && project.teamShareActive === 1))) {
        return { id: project.id, name: project.name };
      }
    } catch { }
    return null;
  }

  private async ensureRedisYjs(canvasId: string) {
    try {
      const exists = await this.redisSync.getLatestState(canvasId);
      if (exists) return;
      const one = await this.repo.findOne({ where: { canvasId } });
      const doc = new Y.Doc();
      if (one?.content) {
        try {
          const parsed = JSON.parse(String(one.content));
          const yNodes = doc.getMap<any>('nodes');
          const yEdges = doc.getMap<any>('edges');
          const nodes: any[] = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
          const edges: any[] = Array.isArray(parsed?.edges) ? parsed.edges : [];
          for (const n of nodes) {
            const id = String((n as any)?.id || '');
            if (id) yNodes.set(id, { ...(n as any) });
          }
          for (const e of edges) {
            const id = String((e as any)?.id || '');
            if (id) yEdges.set(id, { ...(e as any) });
          }
        } catch { }
      }
      const state = Y.encodeStateAsUpdate(doc);
      const b64 = Buffer.from(state).toString('base64');
      await this.redisSync.setSnapshotV2(canvasId, b64);
      await this.redisSync.setState(canvasId, b64);
      try {
        await this.redisSync.setMeta(canvasId, { updated_at: Date.now(), last_stream_id: '' });
      } catch { }
    } catch { }
  }

  async create(req: Request, body: any) {
    const canvasId = genCanvasId();
    const pid = body.projectId !== undefined ? Number(body.projectId) : 0;
    const suffix = String(canvasId).split('_').pop() || '';
    const defaultTitle = `未命名画布${suffix ? '_' + suffix : ''}`;
    const obj = this.repo.create({ userId: req.user.id, projectId: pid, canvasId, title: (body.title && String(body.title).trim()) || defaultTitle });
    const teamId = body.teamId !== undefined ? Number(body.teamId) : 0;
    if (teamId) {
      const isMember = await this.teamService.isTeamMember(teamId, req.user.id);
      if (!isMember) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
      (obj as any).teamId = teamId;
      (obj as any).teamShareActive = 1;
    }
    const saved = await this.repo.save(obj);
    try {
      const doc = new Y.Doc();
      const state = Y.encodeStateAsUpdate(doc);
      const b64 = Buffer.from(state).toString('base64');
      await this.redisSync.setSnapshotV2(saved.canvasId, b64);
      await this.redisSync.setState(saved.canvasId, b64);
      try {
        await this.redisSync.setMeta(saved.canvasId, { updated_at: Date.now(), last_stream_id: '' });
      } catch { }
    } catch { }
    return { id: saved.id, canvasId: saved.canvasId };
  }

  async listByProject(req: Request, params: any) {
    const { projectId, page = 1, size = 10, order = 'desc' } = params;
    const qb = this.repo.createQueryBuilder('canvas');
    qb.where('canvas.userId = :userId', { userId: req.user.id }).andWhere('canvas.projectId = :pid', { pid: Number(projectId) });
    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.workUrl',
      'canvas.description',
      'canvas.tags',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.projectId',
      'canvas.canvasProjectId',
      'canvas.shareActive',
      'canvas.shareId',
      'canvas.teamId',
      'canvas.teamShareActive',
    ]);
    const [rows, count] = await qb
      .orderBy('canvas.updatedAt', order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();
    return { rows: formatCreateOrUpdateDate(rows), count, page };
  }

  async listAll(req: Request, params: any) {
    const { page = 1, size = 10, order = 'desc' } = params;
    const qb = this.repo.createQueryBuilder('canvas');
    qb.where('canvas.userId = :userId', { userId: req.user.id });
    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.workUrl',
      'canvas.description',
      'canvas.tags',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.projectId',
      'canvas.canvasProjectId',
      'canvas.shareActive',
      'canvas.shareId',
      'canvas.teamId',
      'canvas.teamShareActive',
    ]);
    const [rows, count] = await qb
      .orderBy('canvas.updatedAt', order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();
    return { rows: formatCreateOrUpdateDate(rows), count, page };
  }

  async adminList(params: any) {
    const { page = 1, size = 10, order = 'desc', q } = params;
    const qb = this.repo.createQueryBuilder('canvas');
    qb.leftJoinAndSelect('canvas.user', 'user');
    if (q) {
      qb.where('canvas.title LIKE :q OR user.username LIKE :q', { q: `%${q}%` });
    }
    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.workUrl',
      'canvas.description',
      'canvas.tags',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.projectId',
      'canvas.canvasProjectId',
      'canvas.shareActive',
      'canvas.shareId',
      'canvas.teamId',
      'canvas.teamShareActive',
      'user.username',
      'user.avatar',
    ]);
    const [rows, count] = await qb
      .orderBy('canvas.updatedAt', order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();

    const formatted = rows.map((r) => {
      const user = (r as any).user;
      return {
        ...r,
        ownerUsername: user?.username,
        ownerAvatar: user?.avatar,
        ownerId: r.userId,
      };
    });

    return { rows: formatCreateOrUpdateDate(formatted), count, page };
  }

  async listByTeam(req: Request, params: any) {
    const start = Date.now();
    const teamId = Number(params.teamId);
    const page = Number(params.page || 1);
    const size = Math.min(100, Math.max(1, Number(params.size || 10)));
    const order = String(params.order || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const q = String(params.q || '').trim();
    if (!teamId) throw new HttpException('teamId_required', HttpStatus.BAD_REQUEST);
    const isMemberStart = Date.now();
    const isMember = await this.teamService.isTeamMember(teamId, req.user.id);
    const isMemberMs = Date.now() - isMemberStart;
    if (!isMember) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    const teamStart = Date.now();
    const team = await (this.teamService as any).teamRepo.findOne({ where: { id: teamId } });
    const teamFindMs = Date.now() - teamStart;
    const isOwner = !!team && team.ownerId === (req.user as any).id;

    const qb = this.repo.createQueryBuilder('canvas');
    qb.where('canvas.teamId = :teamId', { teamId })
      .andWhere('(canvas.teamShareActive = 1 OR canvas.userId = :requesterId)', { requesterId: req.user.id });

    if (q) {
      qb.andWhere('canvas.title LIKE :q', { q: `%${q}%` });
    }

    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.workUrl',
      'canvas.description',
      'canvas.tags',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.projectId',
      'canvas.canvasProjectId',
      'canvas.shareActive',
      'canvas.shareId',
      'canvas.teamId',
      'canvas.teamShareActive',
    ]);
    const canvasQueryStart = Date.now();
    const [rows, count] = await qb
      .orderBy('canvas.updatedAt', order)
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();
    const canvasQueryMs = Date.now() - canvasQueryStart;
    const formatted = formatCreateOrUpdateDate(rows) as any[];
    const ownerIds = Array.from(new Set(formatted.map((r: any) => r.userId)));
    const ownerStart = Date.now();
    const owners = ownerIds.length ? await this.userRepo.find({ where: { id: In(ownerIds) } }) : [];
    const ownerFindMs = Date.now() - ownerStart;
    const map: Record<number, any> = {};
    for (const o of owners) map[o.id] = o;
    const userId = (req.user as any).id;
    const enriched = formatted.map((r: any) => ({
      ...r,
      ownerUsername: map[r.userId]?.username,
      canDelete: r.userId === userId || isOwner,
    }));
    const totalMs = Date.now() - start;
    if (totalMs > 300) {
      Logger.warn(
        `canvas_list_team_slow userId=${userId} teamId=${teamId} size=${size} isMemberMs=${isMemberMs} teamFindMs=${teamFindMs} canvasQueryMs=${canvasQueryMs} ownerFindMs=${ownerFindMs} totalMs=${totalMs}`,
        'CanvasService',
      );
    }
    return { rows: enriched, count, page, isOwner };
  }

  async listSharedToMe(req: Request, params: any) {
    const { page = 1, size = 10, order = 'desc' } = params;
    const userId = req.user.id;
    const shareRecords = await this.shareRepo.find({ where: { userId, active: 1 } });
    const shareCanvasIds = shareRecords.map((r) => r.canvasId);
    if (!shareCanvasIds.length) return { rows: [], count: 0, page };
    const qb = this.repo.createQueryBuilder('canvas');
    qb.where('canvas.canvasId IN (:...cids)', { cids: shareCanvasIds });
    qb.andWhere('canvas.userId != :uid', { uid: userId });
    qb.andWhere('(canvas.teamId IS NULL OR canvas.teamId = 0)');
    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.workUrl',
      'canvas.description',
      'canvas.tags',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.projectId',
      'canvas.canvasProjectId',
      'canvas.shareActive',
      'canvas.shareId',
      'canvas.teamId',
      'canvas.teamShareActive',
    ]);
    const [rows, count] = await qb
      .orderBy('canvas.updatedAt', order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();
    const formatted = formatCreateOrUpdateDate(rows) as any[];
    const ownerIds = Array.from(new Set(formatted.map((r: any) => r.userId)));
    const owners = ownerIds.length ? await this.userRepo.find({ where: { id: In(ownerIds) } }) : [];
    const map: Record<number, any> = {};
    for (const o of owners) {
      map[o.id] = o;
    }
    const enriched = formatted.map((r: any) => {
      const o = map[r.userId];
      return { ...r, ownerUsername: o?.username, ownerAvatar: o?.avatar };
    });
    return { rows: enriched, count, page };
  }

  private async isCanvasMember(userId: number, canvas: CanvasEntity) {
    return canAccessCanvasRecord(userId, canvas, this.teamService, async (canvasId, id) =>
      !!(await this.shareRepo.findOne({ where: { canvasId, userId: id, active: 1 } })));
  }

  async requireCommentRead(userId: number | undefined, canvasId: string, share?: string) {
    if (typeof share === 'string' && share.length > 0) {
      const shared = await this.repo.findOne({ where: { canvasId, shareActive: 1, shareId: share }, select: { canvasId: true } });
      if (shared) return;
    }
    await this.requireCanvasMember(userId, canvasId);
  }

  async requireCanvasMember(userId: number, canvasId: string) {
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    const canvas = await this.repo.findOne({
      where: { canvasId },
      select: { canvasId: true, userId: true, teamId: true, teamShareActive: true },
    });
    if (!canvas || !(await this.isCanvasMember(userId, canvas))) {
      throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    }
  }

  async detail(req: Request, params: any) {
    const pid = params.projectId !== undefined ? Number(params.projectId) : undefined;
    const userId = req.user.id;
    const where: any = { userId, canvasId: String(params.canvasId) };
    if (pid !== undefined) where.projectId = pid;
    const canvas = await this.repo.findOne({ where }) ?? await this.repo.findOne({ where: { canvasId: where.canvasId } });
    if (!canvas) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    const isOwner = canvas.userId === userId;
    const isTeamMember = !!canvas.teamId && await this.teamService.isTeamMember(canvas.teamId, userId);
    const isSharedTeamMember = isTeamMember && canvas.teamShareActive === 1;
    if (!isOwner && !isSharedTeamMember) {
      const personalShare = !canvas.teamId && await this.shareRepo.findOne({ where: { canvasId: canvas.canvasId, userId, active: 1 } });
      if (!personalShare) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    }
    if (isOwner) await this.ensureRedisYjs(canvas.canvasId);
    const canvasProject = await this.getCanvasProject(canvas, userId, isTeamMember);
    const data = formatCreateOrUpdateDate(canvas) as any;
    if (!isSharedTeamMember) return { ...data, canEdit: true, isOwner, canvasProject };

    const payerId = await this.teamService.getOwnerByCanvas(canvas);
    const balance = await this.userBalanceService.queryUserBalance(payerId);
    const teamBalance = balance && {
      sumDrawMjCount: balance.sumDrawMjCount,
      memberDrawMjCount: balance.memberDrawMjCount,
      expirationTime: balance.expirationTime,
    };
    return { ...data, canEdit: true, isOwner, teamBalance, canvasProject };
  }

  async publicDetail(params: any) {
    const cid = String(params.canvasId || '');
    const one = await this.repo.findOne({ where: { canvasId: cid } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    const sid = String(params.share || '');
    if (!(one.shareActive === 1)) throw new HttpException('你没有访问权限', HttpStatus.FORBIDDEN);
    if (!sid || sid !== (one.shareId || '')) throw new HttpException('你没有访问权限', HttpStatus.FORBIDDEN);
    const data = formatCreateOrUpdateDate(one) as any;
    try {
      await this.ensureRedisYjs(one.canvasId);
    } catch { }
    return data;
  }

  private parseJsonMaybe(value: any) {
    if (!value) return null;
    if (typeof value === 'object') return value;
    try {
      return JSON.parse(String(value));
    } catch {
      return null;
    }
  }

  private pushUrl(urls: string[], value: any) {
    const url = typeof value === 'string' ? value.trim() : '';
    if (url && /^https?:\/\//i.test(url) && !urls.includes(url)) urls.push(url);
  }

  private collectImageUrls(value: any, urls: string[] = []) {
    if (!value) return urls;
    if (typeof value === 'string') {
      this.pushUrl(urls, value);
      return urls;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => this.collectImageUrls(item, urls));
      return urls;
    }
    if (typeof value === 'object') {
      this.pushUrl(urls, value.url);
      this.pushUrl(urls, value.imageUrl);
      this.pushUrl(urls, value.image_url);
      this.pushUrl(urls, value.cosUrl);
      this.pushUrl(urls, value.originalUrl);
      this.collectImageUrls(value.imageUrls, urls);
      this.collectImageUrls(value.imgUrls, urls);
      this.collectImageUrls(value.images, urls);
      this.collectImageUrls(value.partnerTaskInfo?.imgUrls, urls);
      this.collectImageUrls(value.data?.imageUrls, urls);
      this.collectImageUrls(value.data?.imgUrls, urls);
    }
    return urls;
  }

  private collectCanonicalFileInfoImageUrls(fileInfo: any, urls: string[] = []) {
    if (!fileInfo || typeof fileInfo !== 'object') return urls;
    if (Array.isArray(fileInfo.images) && fileInfo.images.length) {
      for (const image of fileInfo.images) {
        if (!image || typeof image !== 'object') {
          this.pushUrl(urls, image);
          continue;
        }
        this.pushUrl(urls, image.cosUrl || image.url || image.imageUrl || image.originalUrl);
      }
      return urls;
    }
    this.pushUrl(urls, fileInfo.cosUrl || fileInfo.url || fileInfo.imageUrl || fileInfo.originalUrl);
    return urls;
  }

  private imageStatus(status: number): CanvasPendingTaskStatus {
    if (status === MidjourneyStatusEnum.DRAWED) return 'success';
    if (status === MidjourneyStatusEnum.DRAWFAIL || status === MidjourneyStatusEnum.DRAWTIMEOUT) return 'failed';
    if (status === MidjourneyStatusEnum.DRAWING) return 'processing';
    return 'pending';
  }

  private musicStatus(status: number): CanvasPendingTaskStatus {
    if (status === 3) return 'success';
    if (status === 4 || status === 5) return 'failed';
    if (status === 2) return 'processing';
    return 'pending';
  }

  private videoStatus(status: string): CanvasPendingTaskStatus {
    const s = String(status || '').toLowerCase();
    if (s === 'completed' || s === 'success' || s === 'succeeded') return 'success';
    if (s === 'failed' || s === 'failure' || s === 'error') return 'failed';
    if (s === 'processing' || s === 'running') return 'processing';
    return 'pending';
  }

  private buildImageResult(task: MidjourneyEntity) {
    const messageInfo = this.parseJsonMaybe(task.messageInfo);
    const fileInfo = this.parseJsonMaybe(task.fileInfo);
    const extend = this.parseJsonMaybe(task.extend);
    const urls = this.collectImageUrls(messageInfo, []);
    this.collectCanonicalFileInfoImageUrls(fileInfo, urls);
    if (!urls.length) this.collectImageUrls(extend, urls);
    const imageUrls = urls.map((url) => ({ url }));
    return {
      imageUrl: urls[0] || null,
      imageUrls,
      imgUrls: urls,
      messageInfo,
      fileInfo,
      extend,
    };
  }

  private buildVideoResult(task: lumaVideoEntity) {
    const info = this.parseJsonMaybe(task.video_info) || {};
    const videoUrl =
      task.video_url ||
      info.video_url ||
      info.videoUrl ||
      info.data?.video_url ||
      info.data?.videoUrl ||
      info.video?.url ||
      info.output ||
      null;
    const coverUrl =
      task.cover_url ||
      info.cover_url ||
      info.coverUrl ||
      info.data?.cover_url ||
      info.data?.coverUrl ||
      info.video?.cover_url ||
      info.video?.coverUrl ||
      null;
    return { videoUrl, video_url: videoUrl, coverUrl, cover_url: coverUrl, videoInfo: info, ...seedanceTaskMetadata(task) };
  }

  private buildMusicResult(task: SunoEntity) {
    const musicUrls = [task.musicUrl].filter((url) => typeof url === 'string' && url.trim());
    const imageUrls = [task.imageUrl].filter((url) => typeof url === 'string' && url.trim());
    return {
      musicUrl: musicUrls[0] || null,
      musicUrls,
      videoUrl: task.videoUrl || null,
      imageUrl: imageUrls[0] || null,
      imageUrls,
      title: task.title || '',
    };
  }

  private consumedPendingTasksKey(canvasId: string) {
    return `set:canvas:${canvasId}:consumed-pending-tasks`;
  }

  private firstPendingResultUrl(row: CanvasPendingTaskRow) {
    const result: any = row.result || {};
    if (row.type === 'image') {
      const list = Array.isArray(result.imgUrls) ? result.imgUrls : [];
      const imageUrls = Array.isArray(result.imageUrls) ? result.imageUrls : [];
      return String(result.imageUrl || list[0] || imageUrls[0]?.url || imageUrls[0] || '').replace(/`/g, '').trim();
    }
    if (row.type === 'video') {
      return String(result.videoUrl || result.video_url || '').replace(/`/g, '').trim();
    }
    const urls = Array.isArray(result.musicUrls) ? result.musicUrls : (result.musicUrl ? [result.musicUrl] : []);
    return String(urls[0] || '').replace(/`/g, '').trim();
  }

  private pendingResultKey(row: Pick<CanvasPendingTaskRow, 'type' | 'canvasNodeId' | 'dbId' | 'taskId'> & { result?: any; resultKey?: string }) {
    const explicit = String((row as any).resultKey || '').trim();
    if (explicit) return explicit;
    const resultUrl = this.firstPendingResultUrl(row as CanvasPendingTaskRow);
    const taskKey = String(row.dbId || row.taskId || '').trim();
    return `${String(row.type || '')}:${String(row.canvasNodeId || '')}:${taskKey}:${resultUrl}`;
  }

  async consumePendingTask(req: Request, body: any) {
    const canvasId = String(body?.canvasId || '').trim();
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    await this.detail(req, { canvasId });
    const row = {
      type: String(body?.type || '') as CanvasPendingTaskType,
      canvasNodeId: String(body?.canvasNodeId || '').trim(),
      dbId: String(body?.dbId || '').trim(),
      taskId: String(body?.taskId || '').trim(),
      resultKey: String(body?.resultKey || '').trim(),
    };
    if (!['image', 'video', 'music'].includes(row.type) || !row.canvasNodeId || (!row.dbId && !row.taskId)) {
      throw new HttpException('invalid_pending_task', HttpStatus.BAD_REQUEST);
    }
    const resultKey = this.pendingResultKey(row);
    const key = this.consumedPendingTasksKey(canvasId);
    const client = this.redis.getClient();
    await (client as any).sAdd(key, resultKey);
    await (client as any).expire(key, 48 * 60 * 60);
    canvasPendingLogger.debug('consume', {
      canvasId,
      type: row.type,
      canvasNodeId: row.canvasNodeId,
      dbId: row.dbId,
      taskId: row.taskId,
    });
    return { ok: true };
  }

  async confirmQuarantinedState(req: Request, body: any) {
    const canvasId = String(body?.canvasId || '').trim();
    const quarantineId = String(body?.quarantineId || '').trim();
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    if (!quarantineId) throw new HttpException('quarantineId_required', HttpStatus.BAD_REQUEST);
    await this.detail(req, { canvasId });

    const entry = await this.redisSync.getQuarantineSnapshot(canvasId, quarantineId);
    if (!entry?.stateB64) throw new HttpException('quarantine_not_found', HttpStatus.NOT_FOUND);
    const maxAgeMs = Number(process.env.CANVAS_QUARANTINE_CONFIRM_TTL_MS || 10 * 60 * 1000);
    if (entry.ts && Date.now() - Number(entry.ts) > maxAgeMs) {
      throw new HttpException('quarantine_expired', HttpStatus.BAD_REQUEST);
    }

    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc, new Uint8Array(Buffer.from(entry.stateB64, 'base64')));
    } catch {
      throw new HttpException('invalid_quarantine_state', HttpStatus.BAD_REQUEST);
    }
    const state = extractCanvasDocState(doc);
    if (state.nodeCount <= 0 && String(body?.confirmEmpty || '') !== 'true') {
      throw new HttpException('empty_quarantine_requires_explicit_confirmation', HttpStatus.BAD_REQUEST);
    }
    if (state.orphanEdges.length) {
      throw new HttpException('quarantine_has_orphan_edges', HttpStatus.BAD_REQUEST);
    }

    const yNodes = doc.getMap<any>('nodes');
    const yEdges = doc.getMap<any>('edges');
    const nodes: any[] = [];
    const edges: any[] = [];
    yNodes.forEach((v: any, k: string) => nodes.push({ id: k, ...(v || {}) }));
    yEdges.forEach((v: any, k: string) => edges.push({ id: k, ...(v || {}) }));
    const content = JSON.stringify({ nodes, edges });

    await this.redisSync.setSnapshotV2(canvasId, entry.stateB64);
    await this.redisSync.setMeta(canvasId, { updated_at: Date.now(), last_stream_id: '' });
    await this.redisSync.clearUpdates(canvasId);
    await this.markRelatedQuarantinesConsumed(canvasId, quarantineId, entry);
    const liveDocReplaced = this.hocuspocusGateway.replaceLiveDocFromSnapshot(canvasId, entry.stateB64, 'quarantine-confirm');
    try {
      await this.snapshotService.saveAndTrimFromDoc(canvasId, doc);
    } catch {}
    await this.repo
      .createQueryBuilder()
      .update(CanvasEntity)
      .set({
        content,
        version: () => 'version + 1',
        updatedAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('canvasId = :canvasId', { canvasId })
      .execute();

    CanvasAuditLogger.write('quarantine_confirmed', {
      canvasId,
      quarantineId,
      nodeCount: nodes.length,
      edgeCount: edges.length,
      liveDocReplaced,
      reason: entry.meta?.reason,
      details: entry.meta?.details,
      userId: (req as any)?.user?.id,
    });

    return { ok: true, canvasId, quarantineId, nodeCount: nodes.length, edgeCount: edges.length, liveDocReplaced };
  }

  async latestQuarantinedState(req: Request, canvasIdInput: string) {
    const canvasId = String(canvasIdInput || '').trim();
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    await this.detail(req, { canvasId });

    const maxAgeMs = Number(process.env.CANVAS_QUARANTINE_CONFIRM_TTL_MS || 10 * 60 * 1000);
    const rows = await this.redisSync.listQuarantineSnapshots(canvasId, 5);
    const now = Date.now();
    const entry = rows.find((row) => {
      const ts = Number(row?.ts || 0);
      return !!row?.stateB64 && !row?.consumed && now - ts <= maxAgeMs;
    });
    if (!entry) return { ok: true, canvasId, quarantine: null };

    const doc = new Y.Doc();
    let nodeCount = 0;
    let edgeCount = 0;
    try {
      Y.applyUpdate(doc, new Uint8Array(Buffer.from(entry.stateB64 || '', 'base64')));
      const state = extractCanvasDocState(doc);
      nodeCount = state.nodeCount;
      edgeCount = state.edgeCount;
    } catch {}

    return {
      ok: true,
      canvasId,
      quarantine: {
        quarantineId: String(entry.ts || ''),
        reason: String(entry.meta?.reason || 'quarantine'),
        details: entry.meta?.details || {},
        ts: Number(entry.ts || 0),
        nodeCount,
        edgeCount,
      },
    };
  }

  async dismissQuarantinedState(req: Request, body: any) {
    const canvasId = String(body?.canvasId || '').trim();
    const quarantineId = String(body?.quarantineId || '').trim();
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    if (!quarantineId) throw new HttpException('quarantineId_required', HttpStatus.BAD_REQUEST);
    await this.detail(req, { canvasId });

    const entry = await this.redisSync.getQuarantineSnapshot(canvasId, quarantineId).catch(() => null);
    await this.markRelatedQuarantinesConsumed(canvasId, quarantineId, entry);
    const liveDocRestored = await this.hocuspocusGateway.restoreLiveDocFromCanonicalSnapshot(canvasId, 'quarantine-dismiss');
    CanvasAuditLogger.write('quarantine_dismissed', {
      canvasId,
      quarantineId,
      liveDocRestored,
      userId: (req as any)?.user?.id,
    });
    return { ok: true, canvasId, quarantineId, liveDocRestored };
  }

  private async markRelatedQuarantinesConsumed(canvasId: string, quarantineId: string, entry?: any) {
    await this.redisSync.markQuarantineSnapshotConsumed(canvasId, quarantineId);
    const signature = String(entry?.meta?.signature || '').trim();
    if (!signature) return;
    try {
      const rows = await this.redisSync.listQuarantineSnapshots(canvasId, 20);
      for (const row of rows || []) {
        if (String(row?.meta?.signature || '') !== signature) continue;
        if (row?.ts) await this.redisSync.markQuarantineSnapshotConsumed(canvasId, row.ts);
        if (row?.key) await this.redisSync.markQuarantineSnapshotConsumed(canvasId, row.key);
      }
      CanvasAuditLogger.write('quarantine_related_consumed', {
        canvasId,
        quarantineId,
        signature,
      });
    } catch {}
  }

  async devTriggerQuarantinedState(req: Request, body: any) {
    const isDev = process.env.NODE_ENV !== 'production' || process.env.WISH_ISDEV === 'true' || process.env.CANVAS_DEV_QUARANTINE === 'true';
    if (!isDev) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    const canvasId = String(body?.canvasId || '').trim();
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    await this.detail(req, { canvasId });

    let stateB64 = await this.redisSync.getSnapshotV2(canvasId);
    if (!stateB64) {
      await this.ensureRedisYjs(canvasId);
      stateB64 = await this.redisSync.getSnapshotV2(canvasId);
    }
    if (!stateB64) throw new HttpException('canvas_state_not_found', HttpStatus.NOT_FOUND);

    const doc = new Y.Doc();
    let nodeCount = 0;
    let edgeCount = 0;
    try {
      Y.applyUpdate(doc, new Uint8Array(Buffer.from(stateB64, 'base64')));
      const state = extractCanvasDocState(doc);
      nodeCount = state.nodeCount;
      edgeCount = state.edgeCount;
    } catch {}
    const details = {
      baselineNodeCount: Number(body?.baselineNodeCount ?? nodeCount),
      baselineEdgeCount: Number(body?.baselineEdgeCount ?? edgeCount),
      currentNodeCount: Number(body?.currentNodeCount ?? nodeCount),
      currentEdgeCount: Number(body?.currentEdgeCount ?? edgeCount),
      droppedNodeIds: Array.isArray(body?.droppedNodeIds) ? body.droppedNodeIds : [],
      dropRatio: Number(body?.dropRatio ?? 0),
      orphanEdgeCount: Number(body?.orphanEdgeCount ?? 0),
      intentHit: false,
      destructiveIntentCount: 0,
      devTrigger: true,
    };
    const quarantine = await this.redisSync.setQuarantineSnapshot(canvasId, stateB64, {
      reason: 'dev_trigger_quarantine',
      details,
      severity: 'quarantine',
      ts: Date.now(),
    });
    const event = {
      type: 'canvas/persist:quarantine',
      payload: {
        canvasId,
        quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
        reason: 'dev_trigger_quarantine',
        details,
      },
      time: Date.now(),
    };
    CanvasCollabHub.broadcast(canvasId, event);
    CanvasAuditLogger.write('quarantine_dev_triggered', {
      canvasId,
      quarantineId: event.payload.quarantineId,
      userId: (req as any)?.user?.id,
    });
    return { ok: true, canvasId, quarantineId: event.payload.quarantineId, nodeCount, edgeCount };
  }

  async filterConsumedPendingRows(canvasId: string, rows: CanvasPendingTaskRow[]) {
    const key = this.consumedPendingTasksKey(canvasId);
    const client = this.redis.getClient();
    const filtered: CanvasPendingTaskRow[] = [];
    let dropped = 0;
    for (const row of rows || []) {
      if (row.status !== 'success' && row.status !== 'failed') {
        filtered.push(row);
        continue;
      }
      const resultKey = this.pendingResultKey(row);
      let consumed = false;
      try {
        consumed = !!(await (client as any).sIsMember(key, resultKey));
      } catch {}
      if (consumed) dropped += 1;
      else filtered.push(row);
    }
    return filtered;
  }

  private pendingTaskBase(type: CanvasPendingTaskType, task: any, status: CanvasPendingTaskStatus, result?: any, error?: string) {
    return {
      type,
      dbId: String(task.id),
      taskId: type === 'image' ? task.message_id || undefined : type === 'video' ? task.luma_video_id || undefined : undefined,
      canvasId: String(task.canvasId || ''),
      canvasNodeId: String(task.canvasNodeId || ''),
      status,
      result,
      error: error || undefined,
      updatedAt: task.updatedAt ? new Date(task.updatedAt).toISOString() : new Date().toISOString(),
    };
  }

  async pendingTasks(req: Request, canvasIdRaw: string) {
    const canvasId = String(canvasIdRaw || '').trim();
    if (!canvasId) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);
    await this.detail(req, { canvasId });

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [images, videos, music] = await Promise.all([
      this.midjourneyRepo
        .createQueryBuilder('task')
        .where('task.canvasId = :canvasId', { canvasId })
        .andWhere('task.canvasNodeId IS NOT NULL')
        .andWhere("task.canvasNodeId != ''")
        .andWhere('task.isDelete = 0')
        .andWhere(
          new Brackets((qb) => {
            qb.where('task.status IN (:...activeStatuses)', {
              activeStatuses: [MidjourneyStatusEnum.WAITING, MidjourneyStatusEnum.DRAWING],
            }).orWhere('task.updatedAt >= :cutoff', { cutoff });
          }),
        )
        .orderBy('task.updatedAt', 'DESC')
        .limit(100)
        .getMany(),
      this.lumaVideoRepo
        .createQueryBuilder('task')
        .where('task.canvasId = :canvasId', { canvasId })
        .andWhere('task.canvasNodeId IS NOT NULL')
        .andWhere("task.canvasNodeId != ''")
        .andWhere('task.isDelete = 0')
        .andWhere(
          new Brackets((qb) => {
            qb.where('task.status IN (:...activeStatuses)', { activeStatuses: ['pending', 'processing'] }).orWhere('task.updatedAt >= :cutoff', {
              cutoff,
            });
          }),
        )
        .orderBy('task.updatedAt', 'DESC')
        .limit(100)
        .getMany(),
      this.sunoRepo
        .createQueryBuilder('task')
        .where('task.canvasId = :canvasId', { canvasId })
        .andWhere('task.canvasNodeId IS NOT NULL')
        .andWhere("task.canvasNodeId != ''")
        .andWhere(
          new Brackets((qb) => {
            qb.where('task.status IN (:...activeStatuses)', { activeStatuses: [1, 2] }).orWhere('task.updatedAt >= :cutoff', { cutoff });
          }),
        )
        .orderBy('task.updatedAt', 'DESC')
        .limit(100)
        .getMany(),
    ]);

    const rows = [
      ...images.map((task) =>
        this.pendingTaskBase('image', task, this.imageStatus(Number(task.status)), this.buildImageResult(task), task.failedReason || undefined),
      ),
      ...videos.map((task) =>
        this.pendingTaskBase('video', task, this.videoStatus(task.status), this.buildVideoResult(task), task.failed_reason || undefined),
      ),
      ...music.map((task) => this.pendingTaskBase('music', task, this.musicStatus(Number(task.status)), this.buildMusicResult(task), undefined)),
    ];

    const sorted = rows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return this.filterConsumedPendingRows(canvasId, sorted);
  }

  // 已移除快照逻辑

  async exploreCategories() {
    // 返回固定分类 + 热门标签
    const hotTags = await this.tagsRepo.find({
      where: { status: 1 },
      order: { weight: 'DESC' },
      take: 10,
    });
    return {
      categories: CANVAS_CATEGORIES,
      hotTags: hotTags.map((t) => ({ id: t.id, name: t.name, group: t.group })),
      rows: CANVAS_CATEGORIES, // 保持向后兼容
    };
  }

  async exploreShowcase(params: any) {
    const type = String(params?.type || 'hero');
    const size = Math.min(20, Math.max(1, Number(params?.size || 10)));
    const showcases = await this.showcaseRepo.find({
      where: { type, status: 1 },
      order: { sortOrder: 'ASC', updatedAt: 'DESC' },
      take: size,
    });
    if (!showcases.length) return { rows: [] };

    const canvasIds = showcases.map((s) => String(s.canvasId).trim()).filter(Boolean);
    if (!canvasIds.length) return { rows: [] };

    const canvases = await this.repo.find({
      where: { canvasId: In(canvasIds), shareActive: 1 },
    });
    const canvasMap = new Map(canvases.map((c) => [String(c.canvasId).trim(), c]));

    // 获取所有画布作者的用户信息
    const ownerIds = Array.from(new Set(canvases.map((c) => c.userId).filter(Boolean)));
    const owners = ownerIds.length ? await this.userRepo.find({ where: { id: In(ownerIds) } }) : [];
    const ownerMap: Record<number, any> = {};
    for (const o of owners) ownerMap[o.id] = o;

    const rows = showcases
      .map((s) => {
        const c = canvasMap.get(String(s.canvasId).trim());
        if (!c) return null;
        const owner = c.userId ? ownerMap[c.userId] : null;
        return {
          ...c,
          sortOrder: s.sortOrder,
          showcaseType: s.type,
          ownerUsername: owner?.username,
          ownerAvatar: owner?.avatar,
        };
      })
      .filter(Boolean);

    return { rows };
  }

  async exploreList(params: any) {
    const page = Number(params.page || 1);
    const size = Math.min(100, Math.max(1, Number(params.size || 20)));
    const order = String(params.order || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const q = String(params.q || '').trim();
    const category = String(params.category || '').trim();
    const tag = String(params.tag || '').trim();

    const qb = this.repo.createQueryBuilder('canvas');
    qb.where('canvas.shareActive = 1');

    // 搜索关键词
    if (q) qb.andWhere('(canvas.title LIKE :q OR canvas.description LIKE :q)', { q: `%${q}%` });

    // 分类筛选（真实筛选）
    if (category && category !== 'all') {
      qb.andWhere('canvas.category = :category', { category });
    }

    // 标签筛选（真实筛选）
    if (tag) {
      // MySQL 的 simple-array 存储为逗号分隔，使用 FIND_IN_SET
      qb.andWhere('FIND_IN_SET(:tag, canvas.tags) > 0', { tag });
    }

    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.workUrl',
      'canvas.description',
      'canvas.tags',
      'canvas.category',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.projectId',
      'canvas.canvasProjectId',
      'canvas.shareActive',
      'canvas.shareId',
      'canvas.teamId',
      'canvas.teamShareActive',
    ]);
    const [rows, count] = await qb
      .orderBy('canvas.updatedAt', order)
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();
    const formatted = formatCreateOrUpdateDate(rows) as any[];
    const ownerIds = Array.from(new Set(formatted.map((r: any) => r.userId)));
    const owners = ownerIds.length ? await this.userRepo.find({ where: { id: In(ownerIds) } }) : [];
    const map: Record<number, any> = {};
    for (const o of owners) map[o.id] = o;
    const enriched = [] as any[];
    for (const r of formatted as any[]) {
      const item: any = {
        canvasId: r.canvasId,
        title: r.title,
        snapshotUrl: r.snapshotUrl,
        workUrl: r.workUrl,
        updatedAt: r.updatedAt,
        ownerUsername: map[r.userId]?.username,
        ownerAvatar: map[r.userId]?.avatar,
        userId: r.userId,
        shareId: r.shareId,
        description: r.description,
        tags: r.tags,
        category: r.category,
      };

      enriched.push(item);
    }
    return { rows: enriched, count, page };
  }

  // 已移除客户端自动保存逻辑

  async clone(req: Request, body: any) {
    const sourceId = String(body.sourceCanvasId || '');
    const title = String(body.title || '');
    if (!sourceId) throw new HttpException('source_required', HttpStatus.BAD_REQUEST);
    const src = await this.repo.findOne({ where: { canvasId: sourceId } });
    if (!src) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    const member = await this.isCanvasMember(req.user.id, src);
    const validShare = src.shareActive === 1 && !!src.shareId && src.shareId === body.share;
    if (!member && !validShare) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    const canCloneInWorkspace = member && (!src.teamId || await this.teamService.isTeamMember(src.teamId, req.user.id));
    const finalTitle = title || `${src.title || '未命名画布'} 副本`;
    const created = await this.createFromContent(
      req.user.id,
      src.content || '',
      src.snapshotUrl || '',
      finalTitle,
      canCloneInWorkspace ? src.projectId || 0 : 0,
      canCloneInWorkspace ? src.teamId || 0 : 0,
    );
    return { canvasId: created.canvasId };
  }

  // 从画布序列化内容创建新画布,供 clone 和模板使用复用
  // 注意:不在这里做 isTeamMember 校验,调用方按需校验(create 接口有自己的校验逻辑)
  async createFromContent(
    userId: number,
    content: string,
    snapshotUrl: string,
    title: string,
    projectId: number = 0,
    teamId: number = 0,
  ): Promise<{ id: number; canvasId: string }> {
    const obj = this.repo.create({
      userId,
      projectId: projectId || 0,
      canvasId: genCanvasId(),
      title: title || '未命名画布',
      content: content || '',
      snapshotUrl: snapshotUrl || '',
    });
    if (teamId) {
      (obj as any).teamId = teamId;
      (obj as any).teamShareActive = 1;
    }
    const saved = await this.repo.save(obj);
    try {
      const doc = new Y.Doc();
      const contentStr = String(saved.content || '');
      if (contentStr) {
        try {
          const parsed = JSON.parse(contentStr);
          const yNodes = doc.getMap<any>('nodes');
          const yEdges = doc.getMap<any>('edges');
          const nodes: any[] = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
          const edges: any[] = Array.isArray(parsed?.edges) ? parsed.edges : [];
          for (const n of nodes) {
            const id = String((n as any)?.id || '');
            if (id) yNodes.set(id, { ...(n as any) });
          }
          for (const e of edges) {
            const id = String((e as any)?.id || '');
            if (id) yEdges.set(id, { ...(e as any) });
          }
        } catch { }
      }
      const state = Y.encodeStateAsUpdate(doc);
      const b64 = Buffer.from(state).toString('base64');
      await this.redisSync.setSnapshotV2(saved.canvasId, b64);
      await this.redisSync.setState(saved.canvasId, b64);
      try {
        await this.redisSync.setMeta(saved.canvasId, { updated_at: Date.now(), last_stream_id: '' });
      } catch { }
    } catch { }
    return { id: saved.id, canvasId: saved.canvasId };
  }

  async update(req: Request, body: any) {
    const cid = String(body.canvasId);
    const one = await this.repo.findOne({ where: { canvasId: cid } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    const isOwner = one.userId === (req.user as any).id;
    let canEdit = isOwner;
    if (!canEdit && one.teamId && one.teamShareActive === 1) {
      const isMember = await this.teamService.isTeamMember(one.teamId, (req.user as any).id);
      if (isMember) canEdit = true;
    }
    if (!canEdit) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    if (body.title !== undefined) one.title = String(body.title || '');
    if (body.snapshotUrl !== undefined) one.snapshotUrl = String(body.snapshotUrl || '');
    if (body.workUrl !== undefined) one.workUrl = String(body.workUrl || '');
    if (body.description !== undefined) one.description = String(body.description || '');
    if (body.tags !== undefined) one.tags = Array.isArray(body.tags) ? body.tags : [];
    if (body.category !== undefined) one.category = String(body.category || '');

    // 自动打标逻辑：如果用户没有设置 category，根据画布内容自动判断
    if (!one.category && one.content) {
      try {
        const parsed = JSON.parse(String(one.content));
        const nodes: any[] = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
        if (nodes.length > 0) {
          const autoResult = this.canvasTagsService.autoTagFromNodes(nodes);
          one.category = autoResult.category;
          // 如果用户没有设置 tags，使用自动生成的
          if (!one.tags || one.tags.length === 0) {
            one.tags = autoResult.tags;
          }
        }
      } catch { }
    }

    const saved = await this.repo.save(one);

    // 增加标签热度
    if (saved.tags && saved.tags.length > 0) {
      try {
        await this.canvasTagsService.incrementWeights(saved.tags);
      } catch { }
    }

    return { ok: true, title: saved.title, snapshotUrl: saved.snapshotUrl, category: saved.category, tags: saved.tags };
  }

  async remove(req: Request, body: any) {
    const cid = String(body.canvasId || '');
    if (!cid) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);

    // 先查找画布（不限制userId，因为owner可以删除任何团队画布）
    const one = await this.repo.findOne({ where: { canvasId: cid } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);

    const userId = req.user.id;
    const isCreator = one.userId === userId;

    // 检查删除权限
    let canDelete = isCreator;
    if (!canDelete && one.teamId) {
      // 检查是否是团队owner
      const team = await (this.teamService as any).teamRepo.findOne({ where: { id: one.teamId } });
      if (team && team.ownerId === userId) {
        canDelete = true;
      }
    }

    if (!canDelete) {
      throw new HttpException('无权删除此画布', HttpStatus.FORBIDDEN);
    }

    try {
      await this.shareRepo.update({ canvasId: cid }, { active: 0 });
    } catch { }
    try {
      await this.repo.softDelete({ id: one.id });
    } catch { }
    return { ok: true, deletedAt: new Date() };
  }

  // ========== 回收站功能 ==========

  /**
   * 检查用户对画布的删除/恢复权限
   * 返回: { canDelete: boolean, canRestore: boolean, isOwner: boolean, isCreator: boolean }
   */
  async checkCanvasPermission(userId: number, canvas: CanvasEntity): Promise<{ canDelete: boolean; canRestore: boolean; isOwner: boolean; isCreator: boolean }> {
    const isCreator = canvas.userId === userId;
    let isOwner = false;

    if (canvas.teamId) {
      const team = await (this.teamService as any).teamRepo.findOne({ where: { id: canvas.teamId } });
      isOwner = team && team.ownerId === userId;
    }

    return {
      canDelete: isCreator || isOwner,
      canRestore: isCreator || isOwner,
      isOwner,
      isCreator,
    };
  }

  /**
   * 获取回收站列表
   */
  async trashList(req: Request, params: any) {
    const teamId = Number(params.teamId);
    const page = Number(params.page || 1);
    const size = Math.min(100, Math.max(1, Number(params.size || 20)));
    const order = String(params.order || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const userId = req.user.id;

    if (!teamId) throw new HttpException('teamId_required', HttpStatus.BAD_REQUEST);

    // 验证用户是团队成员
    const isMember = await this.teamService.isTeamMember(teamId, userId);
    if (!isMember) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);

    // 检查是否是团队owner
    const team = await (this.teamService as any).teamRepo.findOne({ where: { id: teamId } });
    const isOwner = team && team.ownerId === userId;

    // 查询已删除的画布（使用 QueryBuilder + withDeleted）
    const qb = this.repo.createQueryBuilder('canvas');
    qb.withDeleted();
    qb.where('canvas.teamId = :teamId', { teamId })
      .andWhere('(canvas.teamShareActive = 1 OR canvas.userId = :requesterId)', { requesterId: req.user.id });
    qb.andWhere('canvas.deletedAt IS NOT NULL');

    // 非owner只能看到自己创建的已删除画布
    if (!isOwner) {
      qb.andWhere('canvas.userId = :userId', { userId });
    }

    qb.select([
      'canvas.id',
      'canvas.canvasId',
      'canvas.title',
      'canvas.snapshotUrl',
      'canvas.description',
      'canvas.deletedAt',
      'canvas.updatedAt',
      'canvas.createdAt',
      'canvas.userId',
      'canvas.teamId',
    ]);

    const [rows, count] = await qb
      .orderBy('canvas.deletedAt', order)
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();

    canvasPendingLogger.debug('trash_list', { teamId, isOwner, rows: rows.length, count });

    // 获取创建者信息
    const ownerIds = Array.from(new Set(rows.map((r: any) => r.userId)));
    const owners = ownerIds.length ? await this.userRepo.find({ where: { id: In(ownerIds) } }) : [];
    const ownerMap: Record<number, any> = {};
    for (const o of owners) ownerMap[o.id] = o;

    // 添加权限标识和创建者信息
    const enriched = rows.map((r: any) => ({
      ...r,
      ownerUsername: ownerMap[r.userId]?.username,
      ownerAvatar: ownerMap[r.userId]?.avatar,
      canRestore: isOwner || r.userId === userId,
      canDelete: isOwner || r.userId === userId,
    }));

    return { rows: enriched, count, page, isOwner };
  }

  /**
   * 恢复画布
   */
  async trashRestore(req: Request, body: any) {
    const cid = String(body.canvasId || '');
    if (!cid) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);

    const userId = req.user.id;

    // 查找已删除的画布
    const one = await this.repo.findOne({
      where: { canvasId: cid },
      withDeleted: true,
    });

    if (!one || !one.deletedAt) {
      throw new HttpException('画布不存在或未被删除', HttpStatus.NOT_FOUND);
    }

    // 检查恢复权限
    const isCreator = one.userId === userId;
    let canRestore = isCreator;

    if (!canRestore && one.teamId) {
      const team = await (this.teamService as any).teamRepo.findOne({ where: { id: one.teamId } });
      if (team && team.ownerId === userId) {
        canRestore = true;
      }
    }

    if (!canRestore) {
      throw new HttpException('无权恢复此画布', HttpStatus.FORBIDDEN);
    }

    // 恢复画布（清除deletedAt）
    one.deletedAt = null;
    await this.repo.save(one);

    return { ok: true, canvasId: cid };
  }

  /**
   * 永久删除画布
   */
  async trashPermanentDelete(req: Request, body: any) {
    const cid = String(body.canvasId || '');
    if (!cid) throw new HttpException('canvasId_required', HttpStatus.BAD_REQUEST);

    const userId = req.user.id;

    // 查找已删除的画布
    const one = await this.repo.findOne({
      where: { canvasId: cid },
      withDeleted: true,
    });

    if (!one || !one.deletedAt) {
      throw new HttpException('画布不存在或未被删除', HttpStatus.NOT_FOUND);
    }

    // 检查删除权限
    const isCreator = one.userId === userId;
    let canDelete = isCreator;

    if (!canDelete && one.teamId) {
      const team = await (this.teamService as any).teamRepo.findOne({ where: { id: one.teamId } });
      if (team && team.ownerId === userId) {
        canDelete = true;
      }
    }

    if (!canDelete) {
      throw new HttpException('无权永久删除此画布', HttpStatus.FORBIDDEN);
    }

    // 永久删除
    await this.repo.delete({ id: one.id });

    return { ok: true, canvasId: cid };
  }

  async updateShare(req: Request, body: any) {
    const cid = String(body.canvasId);
    const one = await this.repo.findOne({ where: { userId: req.user.id, canvasId: cid } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    if (body.shareActive !== undefined) one.shareActive = body.shareActive ? 1 : 0;
    if (body.shareId !== undefined) one.shareId = String(body.shareId || '');
    if (body.shareUrl !== undefined) one.shareUrl = String(body.shareUrl || '');
    const saved = await this.repo.save(one);
    return { ok: true, shareActive: !!saved.shareActive, shareId: saved.shareId, shareUrl: saved.shareUrl };
  }

  async updateTeamShare(req: Request, body: any) {
    const cid = String(body.canvasId);
    const one = await this.repo.findOne({ where: { userId: req.user.id, canvasId: cid } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    if (body.active !== undefined) {
      if (body.active) {
        const teamId = Number(body.teamId) || one.teamId || (await this.teamService.init(req)).id;
        if (!await this.teamService.isTeamMember(teamId, req.user.id)) {
          throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
        }
        one.teamId = teamId;
      } else {
        // 关闭团队共享时保留 teamId（用于归属），仅关闭共享开关
        one.teamId = one.teamId || null;
      }
      one.teamShareActive = body.active ? 1 : 0;
    }
    const saved = await this.repo.save(one);
    return { ok: true, teamShareActive: !!saved.teamShareActive, teamId: saved.teamId };
  }

  async getTeamShareMembers(req: Request, params: any) {
    const cid = String(params.canvasId || '');
    const one = await this.repo.findOne({ where: { userId: req.user.id, canvasId: cid } });
    if (!one) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    if (!one.teamId) return { rows: [] };
    const list = await this.memberRepo.find({ where: { teamId: one.teamId } });
    const actives = await this.shareRepo.find({ where: { canvasId: cid } });
    const users = await this.userRepo.find({ where: { id: In(list.map((x) => x.userId)) } });
    const rows = list.map((m) => {
      const u = users.find((x) => x.id === m.userId);
      const a = actives.find((x) => x.userId === m.userId);
      return { userId: m.userId, role: m.role, active: !!(a && a.active === 1), user: { id: u?.id, username: u?.username, avatar: u?.avatar } };
    });
    return { rows };
  }

  async setTeamShareMembers(req: Request, body: any) {
    const cid = String(body.canvasId || '');
    const one = await this.repo.findOne({ where: { userId: req.user.id, canvasId: cid } });
    if (!one) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    const list: Array<{ userId: number; active: boolean }> = Array.isArray(body.list) ? body.list : [];
    for (const it of list) {
      const exists = await this.shareRepo.findOne({ where: { canvasId: cid, userId: it.userId } });
      if (exists) {
        exists.active = it.active ? 1 : 0;
        await this.shareRepo.save(exists);
      } else {
        await this.shareRepo.save({ canvasId: cid, userId: it.userId, active: it.active ? 1 : 0 });
      }
    }
    return { ok: true };
  }

  async getShareInfo(req: Request, params: any) {
    const cid = String(params.canvasId || '');
    const one = await this.repo.findOne({ where: { userId: req.user.id, canvasId: cid } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    return { shareActive: !!one.shareActive, shareId: one.shareId, shareUrl: one.shareUrl };
  }
}
