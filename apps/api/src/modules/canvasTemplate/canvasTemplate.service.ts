import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { CanvasTemplateEntity } from './canvasTemplate.entity';
import { CanvasEntity } from '../canvas/canvas.entity';
import { CanvasService } from '../canvas/canvas.service';
import { TeamService } from '../team/team.service';
import {
  SetTemplateDto,
  UseTemplateDto,
  CaptureFromCanvasDto,
  ListAdminDto,
} from './dto/canvasTemplate.dto';

@Injectable()
export class CanvasTemplateService {
  constructor(
    @InjectRepository(CanvasTemplateEntity)
    private readonly repo: Repository<CanvasTemplateEntity>,
    @InjectRepository(CanvasEntity)
    private readonly canvasRepo: Repository<CanvasEntity>,
    private readonly canvasService: CanvasService,
    private readonly teamService: TeamService,
  ) {}

  // 用户端列表:只返已上架,按 order desc + id desc
  async list() {
    const rows = await this.repo.find({
      where: { status: 1 },
      order: { order: 'DESC', id: 'DESC' },
    });
    const list = rows.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      coverUrl: t.coverUrl,
      category: t.category || '',
      tags: t.tags || [],
    }));
    return { list };
  }

  // 用户端模板详情(用于预览页加载内容)
  async detail(body: { templateId: number }) {
    const id = Number(body?.templateId);
    if (!id) throw new HttpException('templateId_required', HttpStatus.BAD_REQUEST);
    const tpl = await this.repo.findOne({ where: { id, status: 1 } });
    if (!tpl) throw new HttpException('template_not_found', HttpStatus.NOT_FOUND);
    return {
      id: tpl.id,
      title: tpl.title,
      description: tpl.description,
      coverUrl: tpl.coverUrl,
      snapshotUrl: tpl.snapshotUrl,
      content: tpl.content || '',
      category: tpl.category || '',
      tags: tpl.tags || [],
    };
  }

  // 用户端使用模板:克隆 content 为新画布,useCount 原子 +1
  async use(req: Request, body: UseTemplateDto) {
    const templateId = Number(body?.templateId);
    if (!templateId) throw new HttpException('templateId_required', HttpStatus.BAD_REQUEST);
    const tpl = await this.repo.findOne({ where: { id: templateId, status: 1 } });
    if (!tpl) throw new HttpException('template_not_found', HttpStatus.NOT_FOUND);

    const finalTitle = (body.title && String(body.title).trim()) || tpl.title || '未命名画布';
    const projectId = body.projectId !== undefined ? Number(body.projectId) : 0;

    // 确定 teamId:前端可能传(localStorage 的 lastActiveTeamId,不可靠),需要后端校验/兜底
    // 1) 前端传了 teamId 且当前用户是该团队成员 → 用它
    // 2) 否则取用户自己 own 的个人团队(注册时自带)
    // 3) 还没有就退化为 0(无团队归属,但至少不会 403)
    let teamId = 0;
    const hintedTeamId = (body as any).teamId !== undefined ? Number((body as any).teamId) : 0;
    if (hintedTeamId) {
      const isMember = await this.teamService.isTeamMember(hintedTeamId, req.user.id);
      if (isMember) teamId = hintedTeamId;
    }
    if (!teamId) {
      const ownTeam = await this.teamService.findTeamByOwnerId(req.user.id);
      if (ownTeam?.id) teamId = ownTeam.id;
    }

    const created = await this.canvasService.createFromContent(
      req.user.id,
      tpl.content || '',
      tpl.coverUrl || tpl.snapshotUrl || '',
      finalTitle,
      projectId,
      teamId,
    );

    // 原子自增使用次数,失败不影响主流程
    try {
      await this.repo.increment({ id: tpl.id }, 'useCount', 1);
    } catch {}

    return { canvasId: created.canvasId };
  }

  // admin:从已有画布抓取 content / snapshotUrl,返回给 admin 编辑表单
  async captureFromCanvas(body: CaptureFromCanvasDto) {
    const sourceId = String(body?.sourceCanvasId || '').trim();
    if (!sourceId) throw new HttpException('source_required', HttpStatus.BAD_REQUEST);
    const src = await this.canvasRepo.findOne({ where: { canvasId: sourceId } });
    if (!src) throw new HttpException('canvas_not_found', HttpStatus.NOT_FOUND);
    return {
      content: src.content || '',
      snapshotUrl: src.snapshotUrl || '',
      sourceCanvasId: src.canvasId,
      title: src.title || '',
    };
  }

  // admin 列表:全部状态,分页 + 标题模糊
  async listAdmin(params: ListAdminDto) {
    const page = Math.max(1, Number(params?.page || 1));
    const size = Math.min(100, Math.max(1, Number(params?.size || 20)));
    const where: any = {};
    if (params?.title) where.title = Like(`%${String(params.title).trim()}%`);
    if (params?.status !== undefined && params.status !== null && (String(params.status) === '0' || String(params.status) === '1')) {
      where.status = Number(params.status);
    }
    const [rows, total] = await this.repo.findAndCount({
      where,
      order: { order: 'DESC', id: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    });
    return { rows, total, page, size };
  }

  // admin:新增或更新(PATCH 语义,只更新 body 里显式传入的字段)
  async setTemplate(body: SetTemplateDto) {
    const data: Partial<CanvasTemplateEntity> = {};
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) throw new HttpException('title_required', HttpStatus.BAD_REQUEST);
      data.title = title;
    }
    if (body.description !== undefined) data.description = body.description;
    if (body.coverUrl !== undefined) data.coverUrl = body.coverUrl;
    if (body.content !== undefined) data.content = body.content;
    if (body.snapshotUrl !== undefined) data.snapshotUrl = body.snapshotUrl;
    if (body.category !== undefined) data.category = body.category ? String(body.category).trim() : null;
    if (body.tags !== undefined) data.tags = Array.isArray(body.tags) ? body.tags : null;
    if (body.order !== undefined) data.order = Number(body.order);
    if (body.status !== undefined) data.status = Number(body.status);
    if (body.sourceCanvasId !== undefined) data.sourceCanvasId = body.sourceCanvasId;

    if (body.id) {
      const exists = await this.repo.findOne({ where: { id: Number(body.id) } });
      if (!exists) throw new HttpException('template_not_found', HttpStatus.NOT_FOUND);
      if (Object.keys(data).length === 0) return { id: Number(body.id) };
      await this.repo.update({ id: Number(body.id) }, data);
      return { id: Number(body.id) };
    }
    // 新建路径:必填校验
    if (!data.title) throw new HttpException('title_required', HttpStatus.BAD_REQUEST);
    // 新建时自动生成业务唯一标识,补默认值
    const saved = await this.repo.save(this.repo.create({
      order: 100,
      status: 1,
      ...data,
      templateUid: uuidv4(),
    }));
    return { id: saved.id };
  }

  // admin:软删
  async delTemplate(body: { id: number }) {
    const id = Number(body?.id);
    if (!id) throw new HttpException('id_required', HttpStatus.BAD_REQUEST);
    await this.repo.softDelete({ id });
    return { id };
  }

  // admin:仅切换上下架状态,避免 setTemplate 整体覆盖把其他字段冲掉
  async toggleStatus(body: { id: number; status: number }) {
    const id = Number(body?.id);
    if (!id) throw new HttpException('id_required', HttpStatus.BAD_REQUEST);
    const status = Number(body?.status);
    if (status !== 0 && status !== 1) throw new HttpException('status_invalid', HttpStatus.BAD_REQUEST);
    await this.repo.update({ id }, { status });
    return { id, status };
  }

  // admin:全量导出(含 content),用于跨服务器同步
  async exportAll() {
    const rows = await this.repo.find({ order: { order: 'DESC', id: 'DESC' } });
    const list = rows.map((t) => ({
      templateUid: t.templateUid,
      title: t.title,
      description: t.description,
      coverUrl: t.coverUrl,
      content: t.content,
      snapshotUrl: t.snapshotUrl,
      category: t.category,
      tags: t.tags,
      order: t.order,
      status: t.status,
      sourceCanvasId: t.sourceCanvasId,
    }));
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      count: list.length,
      list,
    };
  }

  // admin:批量导入(按 templateUid upsert,无 uid 则新建并生成 uid)
  async importBatch(body: { list: any[]; overwrite?: boolean }) {
    const arr = Array.isArray(body?.list) ? body.list : [];
    if (!arr.length) throw new HttpException('list_empty', HttpStatus.BAD_REQUEST);
    const overwrite = body.overwrite !== false; // 默认覆盖已有
    let created = 0;
    let updated = 0;
    let skipped = 0;
    for (const item of arr) {
      if (!item || !item.title) {
        skipped++;
        continue;
      }
      const incomingUid = String(item.templateUid || '').trim();
      const data: Partial<CanvasTemplateEntity> = {
        title: String(item.title),
        description: item.description ?? null,
        coverUrl: item.coverUrl ?? null,
        content: item.content ?? null,
        snapshotUrl: item.snapshotUrl ?? null,
        category: item.category ? String(item.category).trim() : null,
        tags: Array.isArray(item.tags) ? item.tags : null,
        order: item.order !== undefined ? Number(item.order) : 100,
        status: item.status !== undefined ? Number(item.status) : 1,
        sourceCanvasId: item.sourceCanvasId ?? null,
      };
      if (incomingUid) {
        const exists = await this.repo.findOne({ where: { templateUid: incomingUid } });
        if (exists) {
          if (overwrite) {
            await this.repo.update({ id: exists.id }, data);
            updated++;
          } else {
            skipped++;
          }
          continue;
        }
        await this.repo.save(this.repo.create({ ...data, templateUid: incomingUid }));
        created++;
      } else {
        await this.repo.save(this.repo.create({ ...data, templateUid: uuidv4() }));
        created++;
      }
    }
    return { created, updated, skipped, total: arr.length };
  }

  // 用户端:从画布发布为模板(强制下架,等运营审核上架)
  async submit(req: Request, body: SetTemplateDto & { sourceCanvasId: string }) {
    const title = String(body?.title || '').trim();
    if (!title) throw new HttpException('title_required', HttpStatus.BAD_REQUEST);
    const sourceCanvasId = String(body?.sourceCanvasId || '').trim();
    if (!sourceCanvasId) throw new HttpException('source_required', HttpStatus.BAD_REQUEST);
    // 验证用户对源画布的所有权,并直接读 content
    const src = await this.canvasRepo.findOne({ where: { canvasId: sourceCanvasId } });
    if (!src) throw new HttpException('canvas_not_found', HttpStatus.NOT_FOUND);
    if (Number(src.userId) !== Number(req.user.id)) {
      throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    }
    const data: Partial<CanvasTemplateEntity> = {
      title,
      description: body.description ?? null,
      coverUrl: body.coverUrl ?? null,
      content: src.content || '',
      snapshotUrl: src.snapshotUrl || null,
      category: body.category ? String(body.category).trim() : null,
      tags: Array.isArray(body.tags) ? body.tags : null,
      order: 100,
      status: 0,
      sourceCanvasId,
    };
    const saved = await this.repo.save(this.repo.create(data));
    return { id: saved.id };
  }
}
