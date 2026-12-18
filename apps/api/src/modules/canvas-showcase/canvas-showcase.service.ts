import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { CanvasShowcaseEntity } from './canvas-showcase.entity';
import { CanvasEntity } from '../canvas/canvas.entity';
import { UserEntity } from '../user/user.entity';

@Injectable()
export class CanvasShowcaseService {
  constructor(
    @InjectRepository(CanvasShowcaseEntity)
    private readonly showcaseRepo: Repository<CanvasShowcaseEntity>,
    @InjectRepository(CanvasEntity)
    private readonly canvasRepo: Repository<CanvasEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async list(query: { type?: string }, page = 1, pageSize = 10) {
    const queryBuilder = this.showcaseRepo
      .createQueryBuilder('showcase')
      .orderBy('showcase.sortOrder', 'ASC')
      .addOrderBy('showcase.updatedAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    if (query.type) {
      queryBuilder.andWhere('showcase.type = :type', { type: query.type });
    }

    const [showcases, count] = await queryBuilder.getManyAndCount();

    // Fetch canvas details for each showcase
    if (showcases.length > 0) {
      const canvasIds = showcases.map((s) => s.canvasId);
      const canvases = await this.canvasRepo.find({
        where: { canvasId: In(canvasIds) },
        select: { canvasId: true, title: true, snapshotUrl: true, description: true, workUrl: true, shareActive: true, shareId: true, userId: true, tags: true, category: true, updatedAt: true, createdAt: true },
      });
      const canvasMap = new Map(canvases.map((c) => [c.canvasId, c]));

      // Fetch owner info for each canvas
      const userIds = Array.from(new Set(canvases.map((c) => c.userId).filter(Boolean)));
      const users = userIds.length ? await this.userRepo.find({ where: { id: In(userIds) } }) : [];
      const userMap: Record<number, any> = {};
      for (const u of users) userMap[u.id] = u;

      const rows = showcases.map((s) => {
        const canvas = canvasMap.get(s.canvasId);
        const owner = canvas?.userId ? userMap[canvas.userId] : null;
        return {
          ...s,
          // 扁平化字段，方便前端直接使用
          canvasId: s.canvasId,
          title: canvas?.title,
          snapshotUrl: canvas?.snapshotUrl,
          description: canvas?.description,
          workUrl: canvas?.workUrl,
          shareActive: canvas?.shareActive,
          shareId: canvas?.shareId,
          tags: canvas?.tags,
          category: canvas?.category,
          updatedAt: canvas?.updatedAt,
          createdAt: canvas?.createdAt,
          ownerUsername: owner?.username,
          ownerAvatar: owner?.avatar,
          userId: canvas?.userId,
        };
      });

      return { rows, count };
    }

    return { rows: showcases, count };
  }

  async add(data: { canvasId: string; type?: string; sortOrder?: number; status?: number }) {
    // Check if canvas exists
    const canvas = await this.canvasRepo.findOne({ where: { canvasId: data.canvasId } });
    if (!canvas) {
      throw new HttpException('画布不存在', HttpStatus.BAD_REQUEST);
    }

    // Check if already in showcase
    const existing = await this.showcaseRepo.findOne({ where: { canvasId: data.canvasId } });
    if (existing) {
      throw new HttpException('该画布已在精选列表中', HttpStatus.BAD_REQUEST);
    }

    const showcase = this.showcaseRepo.create({
      canvasId: data.canvasId,
      type: data.type || 'hero',
      sortOrder: data.sortOrder ?? 0,
      status: data.status ?? 1,
    });

    return await this.showcaseRepo.save(showcase);
  }

  async update(id: number, data: { canvasId?: string; type?: string; sortOrder?: number; status?: number }) {
    const showcase = await this.showcaseRepo.findOne({ where: { id } });
    if (!showcase) {
      throw new HttpException('记录不存在', HttpStatus.BAD_REQUEST);
    }

    // Filter out undefined/null values
    const updateData = Object.keys(data).reduce((acc, key) => {
      if (data[key] !== undefined && data[key] !== null && key !== 'id') {
        acc[key] = data[key];
      }
      return acc;
    }, {} as Record<string, any>);

    if (Object.keys(updateData).length === 0) {
      return showcase;
    }

    await this.showcaseRepo.update({ id }, updateData);
    return await this.showcaseRepo.findOne({ where: { id } });
  }

  async del(id: number) {
    if (!id) {
      throw new HttpException('缺失必要参数!', HttpStatus.BAD_REQUEST);
    }
    const res = await this.showcaseRepo.delete({ id });
    return res;
  }

  async searchCanvas(query: { q?: string; page?: number; pageSize?: number }) {
    const page = Number(query.page || 1);
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize || 10)));
    const q = String(query.q || '').trim();

    const queryBuilder = this.canvasRepo
      .createQueryBuilder('canvas')
      .where('canvas.shareActive = 1')
      .select(['canvas.canvasId', 'canvas.title', 'canvas.snapshotUrl', 'canvas.description', 'canvas.workUrl'])
      .orderBy('canvas.updatedAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    if (q) {
      queryBuilder.andWhere('(canvas.title LIKE :q OR canvas.canvasId LIKE :q)', { q: `%${q}%` });
    }

    const [rows, count] = await queryBuilder.getManyAndCount();
    return { rows, count };
  }
}
