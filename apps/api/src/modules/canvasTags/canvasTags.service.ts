import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { CanvasTagsEntity } from './canvasTags.entity';

// 节点类型 -> 分类映射
const NODE_TO_CATEGORY: Record<string, string> = {
  video: 'video',
  image: 'image',
  text: 'text',
  music: 'music',
};

// 节点类型 -> 自动标签映射
const NODE_TO_TAGS: Record<string, string[]> = {
  video: ['视频生成'],
  image: ['AI绘画'],
  text: ['文本创作'],
  music: ['音乐生成'],
};

@Injectable()
export class CanvasTagsService {
  constructor(
    @InjectRepository(CanvasTagsEntity)
    private readonly repo: Repository<CanvasTagsEntity>,
  ) {}

  // 获取所有可用标签（分组）
  async list(query?: { group?: string; status?: number }) {
    const where: any = {};
    if (query?.group) where.group = query.group;
    if (query?.status !== undefined) where.status = query.status;
    else where.status = 1;

    const rows = await this.repo.find({
      where,
      order: { weight: 'DESC', id: 'ASC' },
    });

    return { rows };
  }

  // 获取热门标签（用于 Explore 页面 TagCloud）
  async getHotTags(limit = 20) {
    const rows = await this.repo.find({
      where: { status: 1 },
      order: { weight: 'DESC' },
      take: limit,
    });
    return { rows };
  }

  // 搜索标签（用于输入框自动完成）
  async search(q: string, limit = 10) {
    if (!q || !q.trim()) return { rows: [] };
    const rows = await this.repo.find({
      where: { name: Like(`%${q.trim()}%`), status: 1 },
      order: { weight: 'DESC' },
      take: limit,
    });
    return { rows };
  }

  // 增加标签权重（每次被使用时调用）
  async incrementWeight(tagName: string) {
    const tag = await this.repo.findOne({ where: { name: tagName } });
    if (tag) {
      tag.weight += 1;
      await this.repo.save(tag);
    }
  }

  // 批量增加标签权重
  async incrementWeights(tagNames: string[]) {
    for (const name of tagNames) {
      await this.incrementWeight(name);
    }
  }

  // 添加新标签（如果不存在）
  async ensureTag(name: string, group = 'general'): Promise<CanvasTagsEntity> {
    let tag = await this.repo.findOne({ where: { name } });
    if (!tag) {
      tag = this.repo.create({ name, group, weight: 1, status: 1 });
      await this.repo.save(tag);
    }
    return tag;
  }

  // 根据画布内容自动推断分类和标签
  autoTagFromNodes(nodes: any[]): { category: string; tags: string[] } {
    const typeCounts: Record<string, number> = {};
    const autoTags = new Set<string>();

    for (const node of nodes) {
      const type = String(node?.type || '').toLowerCase();
      if (NODE_TO_CATEGORY[type]) {
        typeCounts[type] = (typeCounts[type] || 0) + 1;
        NODE_TO_TAGS[type]?.forEach((t) => autoTags.add(t));
      }
    }

    // 根据节点数量权重确定一级分类
    let category = 'workflow'; // 默认
    let maxCount = 0;
    for (const [type, count] of Object.entries(typeCounts)) {
      if (count > maxCount) {
        maxCount = count;
        category = NODE_TO_CATEGORY[type] || 'workflow';
      }
    }

    // 如果有多种节点类型，归类为 workflow
    const uniqueTypes = Object.keys(typeCounts).filter((t) => t !== 'text');
    if (uniqueTypes.length > 1) {
      category = 'workflow';
      autoTags.add('工作流');
    }

    return {
      category,
      tags: Array.from(autoTags),
    };
  }

  // ========== Admin 管理接口 ==========

  async adminList(query: { page?: number; size?: number; q?: string; group?: string }) {
    const page = Number(query.page || 1);
    const size = Math.min(100, Math.max(1, Number(query.size || 20)));
    const qb = this.repo.createQueryBuilder('tag');

    if (query.q) {
      qb.andWhere('tag.name LIKE :q', { q: `%${query.q}%` });
    }
    if (query.group) {
      qb.andWhere('tag.group = :group', { group: query.group });
    }

    const [rows, count] = await qb
      .orderBy('tag.weight', 'DESC')
      .addOrderBy('tag.id', 'ASC')
      .skip((page - 1) * size)
      .take(size)
      .getManyAndCount();

    return { rows, count, page };
  }

  async adminCreate(data: { name: string; group?: string; weight?: number; status?: number }) {
    const existing = await this.repo.findOne({ where: { name: data.name } });
    if (existing) {
      throw new HttpException('标签已存在', HttpStatus.BAD_REQUEST);
    }
    const tag = this.repo.create({
      name: data.name,
      group: data.group || 'general',
      weight: data.weight ?? 0,
      status: data.status ?? 1,
    });
    return await this.repo.save(tag);
  }

  async adminUpdate(id: number, data: { name?: string; group?: string; weight?: number; status?: number }) {
    const tag = await this.repo.findOne({ where: { id } });
    if (!tag) {
      throw new HttpException('标签不存在', HttpStatus.NOT_FOUND);
    }
    if (data.name !== undefined) tag.name = data.name;
    if (data.group !== undefined) tag.group = data.group;
    if (data.weight !== undefined) tag.weight = data.weight;
    if (data.status !== undefined) tag.status = data.status;
    return await this.repo.save(tag);
  }

  async adminDelete(id: number) {
    const tag = await this.repo.findOne({ where: { id } });
    if (!tag) {
      throw new HttpException('标签不存在', HttpStatus.NOT_FOUND);
    }
    await this.repo.delete({ id });
    return { ok: true };
  }
}
