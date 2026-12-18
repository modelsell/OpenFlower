import { Injectable, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CanvasAssetEntity } from './canvasAsset.entity';
import { CreateAssetDto } from './dto/create-asset.dto';
import { QueryMyAssetsDto, QueryPublicAssetsDto, QueryRecentAssetsDto, QueryTeamAssetsDto } from './dto/query-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';
import { Request } from 'express';
import { TeamService } from '../../team/team.service';
import { createRandomUid } from '@/common/utils';

@Injectable()
export class CanvasAssetsService {
  constructor(@InjectRepository(CanvasAssetEntity) private readonly repo: Repository<CanvasAssetEntity>, private readonly teamService: TeamService) {}

  async create(req: Request, body: CreateAssetDto) {
    const userId = Number((req as any).user?.id || 0);
    const tagsJson = body.tags ? JSON.stringify(body.tags) : null;
    const cat: any = (body as any).category || null;
    const nodeType: any = (body as any).nodeType || null;
    const sourceRaw: any = (body as any).source && typeof (body as any).source === 'object' ? (body as any).source : null;
    const sourceNodeId = body.sourceNodeId || sourceRaw?.nodeId || null;
    const projectId = typeof body.projectId === 'number' ? body.projectId : typeof sourceRaw?.projectId === 'number' ? sourceRaw.projectId : null;
    let sourceObj: any = sourceRaw ? { ...sourceRaw } : null;
    if (cat === 'role') {
      const fallbackId = `subject_${createRandomUid()}`;
      const images = Array.isArray(sourceObj?.images) ? sourceObj.images : [];
      const first = String(body.coverUrl || body.url || '').trim();
      const mergedImages = [first, ...images]
        .map((u) => String(u || '').trim())
        .filter((u) => !!u)
        .filter((u, i, arr) => arr.indexOf(u) === i)
        .slice(0, 3);
      if (!sourceObj) sourceObj = {};
      if (!sourceObj.subjectId) sourceObj.subjectId = fallbackId;
      if (!sourceObj.subjectName && body.title) sourceObj.subjectName = body.title;
      if (!sourceObj.images || !Array.isArray(sourceObj.images) || !sourceObj.images.length) sourceObj.images = mergedImages;
    }
    const sourceJson = sourceObj ? JSON.stringify(sourceObj) : null;
    const mappedType: any = cat === 'prompt' ? 'text' : cat === 'audio' ? 'audio' : cat === 'video' ? 'video' : 'image';
    const fallbackNodeType: 'text' | 'image' | 'video' | 'music' | 'audio' = mappedType === 'audio' ? 'music' : mappedType;
    const resolvedNodeType: 'text' | 'image' | 'video' | 'music' | 'audio' =
      typeof nodeType === 'string' && ['text', 'image', 'video', 'music', 'audio'].includes(nodeType as any) ? (nodeType as any) : fallbackNodeType;
    const ent = this.repo.create({
      type: mappedType,
      category: cat || (body.type === 'image' ? 'image' : body.type === 'video' ? 'video' : body.type === 'audio' ? 'audio' : 'prompt'),
      url: body.url,
      title: body.title || '',
      coverUrl: body.coverUrl || '',
      ownerId: userId,
      teamId: null,
      isPublic: body.isPublic ?? 0,
      tagsJson,
      nodeType: resolvedNodeType,
      sourceNodeId,
      projectId,
      sourceJson,
      usageCount: 0,
      lastUsedAt: null,
    });
    if (body.teamId) {
      const tid = Number(body.teamId);
      const isMember = await this.teamService.isTeamMember(tid, userId);
      if (!isMember) {
        throw new ForbiddenException('not_team_member');
      }
      ent.teamId = tid;
    }
    const saved = await this.repo.save(ent);
    return this.format(saved);
  }

  async listMy(req: Request, query: QueryMyAssetsDto) {
    const userId = Number((req as any).user?.id || 0);
    const where: any = { ownerId: userId };
    if (query.type) where.type = query.type;
    if ((query as any).category) where.category = (query as any).category;
    const list = await this.repo.find({ where, order: { id: 'DESC' } });
    return this.filterByQuery(list, query.q).map(this.format);
  }

  async listPublic(query: QueryPublicAssetsDto) {
    const where: any = { isPublic: 1 };
    if (query.type) where.type = query.type;
    if ((query as any).category) where.category = (query as any).category;
    const list = await this.repo.find({ where, order: { id: 'DESC' } });
    return this.filterByQuery(list, query.q).map(this.format);
  }

  async listRecent(req: Request, query: QueryRecentAssetsDto) {
    const userId = Number((req as any).user?.id || 0);
    const limit = Math.min(Math.max(Number(query.limit || 50), 1), 200);
    const list = await this.repo.find({ where: { ownerId: userId }, order: { lastUsedAt: 'DESC' }, take: limit });
    return list.map(this.format);
  }

  async listTeam(req: Request, query: QueryTeamAssetsDto) {
    const userId = Number((req as any).user?.id || 0);
    const teamId = Number(query.teamId || 0);
    if (!teamId) {
      throw new BadRequestException('teamId_required');
    }
    const isMember = await this.teamService.isTeamMember(teamId, userId);
    if (!isMember) {
      throw new ForbiddenException('not_team_member');
    }
    const where: any = { teamId };
    if (query.type) where.type = query.type;
    if ((query as any).category) where.category = (query as any).category;
    const list = await this.repo.find({ where, order: { id: 'DESC' } });
    return this.filterByQuery(list, query.q).map(this.format);
  }

  async update(req: Request, id: number, data: UpdateAssetDto) {
    const userId = Number((req as any).user?.id || 0);
    const ent = await this.repo.findOne({ where: { id } });
    if (!ent || ent.ownerId !== userId) return { ok: false, message: 'not found' };
    ent.title = typeof data.title === 'string' ? data.title : ent.title;
    ent.url = typeof data.url === 'string' ? data.url : ent.url;
    ent.coverUrl = typeof data.coverUrl === 'string' ? data.coverUrl : ent.coverUrl;
    const cat: any = (data as any).category || (ent as any).category;
    (ent as any).category = cat;
    const nodeType: any = (data as any).nodeType;
    ent.type = cat === 'prompt' ? 'text' : cat === 'audio' ? 'audio' : cat === 'video' ? 'video' : 'image';
    const fallbackNodeType: 'text' | 'image' | 'video' | 'music' | 'audio' = (ent.type as any) === 'audio' ? 'music' : (ent.type as any);
    ent.nodeType =
      typeof nodeType === 'string' && ['text', 'image', 'video', 'music', 'audio'].includes(nodeType as any)
        ? (nodeType as any)
        : (ent.nodeType as any) || fallbackNodeType;
    ent.isPublic = typeof data.isPublic === 'number' ? data.isPublic : ent.isPublic;
    if (data.tags) ent.tagsJson = JSON.stringify(data.tags);
    const sourceRaw: any = (data as any).source && typeof (data as any).source === 'object' ? (data as any).source : null;
    if (sourceRaw) {
      const catRaw: any = (data as any).category || (ent as any).category;
      const sourceObj: any = { ...sourceRaw };
      if (catRaw === 'role') {
        const fallbackId = sourceObj.subjectId || `subject_${createRandomUid()}`;
        const images = Array.isArray(sourceObj?.images) ? sourceObj.images : [];
        const first = String((data as any).coverUrl || (data as any).url || ent.coverUrl || ent.url || '').trim();
        const mergedImages = [first, ...images]
          .map((u) => String(u || '').trim())
          .filter((u) => !!u)
          .filter((u, i, arr) => arr.indexOf(u) === i)
          .slice(0, 3);
        sourceObj.subjectId = fallbackId;
        if (!sourceObj.subjectName && ent.title) sourceObj.subjectName = ent.title;
        if (!sourceObj.images || !Array.isArray(sourceObj.images) || !sourceObj.images.length) sourceObj.images = mergedImages;
      }
      ent.sourceJson = JSON.stringify(sourceObj);
    }
    if (typeof data.teamId !== 'undefined') {
      const tid = Number(data.teamId || 0);
      if (tid > 0) {
        const isMember = await this.teamService.isTeamMember(tid, userId);
        if (!isMember) {
          throw new ForbiddenException('not_team_member');
        }
        (ent as any).teamId = tid;
      } else {
        (ent as any).teamId = null;
      }
    }
    const saved = await this.repo.save(ent);
    return this.format(saved);
  }

  async remove(req: Request, id: number) {
    const userId = Number((req as any).user?.id || 0);
    const ent = await this.repo.findOne({ where: { id } });
    if (!ent || ent.ownerId !== userId) return { ok: false, message: 'not found' };
    await this.repo.softDelete({ id });
    return { ok: true };
  }

  async markUsed(req: Request, id: number) {
    const userId = Number((req as any).user?.id || 0);
    const ent = await this.repo.findOne({ where: { id } });
    if (!ent || ent.ownerId !== userId) return { ok: false, message: 'not found' };
    ent.usageCount = (ent.usageCount || 0) + 1;
    ent.lastUsedAt = new Date();
    await this.repo.save(ent);
    return { ok: true };
  }

  private filterByQuery(list: CanvasAssetEntity[], q?: string) {
    const qq = String(q || '')
      .trim()
      .toLowerCase();
    if (!qq) return list;
    return list.filter((x) => {
      const title = String(x.title || '').toLowerCase();
      const tags: string[] = x.tagsJson ? JSON.parse(x.tagsJson) || [] : [];
      return (
        title.includes(qq) ||
        tags.some((t) =>
          String(t || '')
            .toLowerCase()
            .includes(qq),
        )
      );
    });
  }

  private format = (x: CanvasAssetEntity) => {
    let sourceFromJson: any = null;
    if (x.sourceJson) {
      try {
        sourceFromJson = JSON.parse(x.sourceJson || '') || null;
      } catch {
        sourceFromJson = null;
      }
    }
    return {
      id: x.id,
      type: x.type,
      category: (x as any).category || null,
      title: x.title,
      url: x.url,
      coverUrl: x.coverUrl,
      ownerId: x.ownerId,
      teamId: (x as any).teamId || null,
      isPublic: x.isPublic,
      tags: x.tagsJson ? JSON.parse(x.tagsJson) || [] : [],
      usageCount: x.usageCount,
      lastUsedAt: x.lastUsedAt,
      nodeType: (x as any).nodeType || null,
      source: {
        ...(sourceFromJson || {}),
        nodeId: x.sourceNodeId || (sourceFromJson ? sourceFromJson.nodeId : undefined),
        projectId: x.projectId || (sourceFromJson ? sourceFromJson.projectId : undefined),
        nodeType: (x as any).nodeType || (sourceFromJson ? sourceFromJson.nodeType : undefined),
      },
      createdAt: x.createdAt,
    };
  };
}
