import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';
import { ProjectEntity } from './project.entity';
import { formatCreateOrUpdateDate } from '@/common/utils';

@Injectable()
export class ProjectService {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly repo: Repository<ProjectEntity>,
  ) {}

  async list(req: Request, params: any, isAdmin = false) {
    const { page = 1, size = 10, q = '', status, order = 'desc' } = params;
    const qb = this.repo.createQueryBuilder('project');
    if (!isAdmin) qb.where('project.userId = :userId', { userId: req.user.id });
    if (q) qb.andWhere('project.title like :q', { q: `%${q}%` });
    if (status !== undefined && status !== '') qb.andWhere('project.status = :status', { status: Number(status) });
    const [rows, count] = await qb
      .orderBy('project.updatedAt', order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();
    return { rows: formatCreateOrUpdateDate(rows), count, page };
  }

  async create(req: Request, body: any) {
    const obj = this.repo.create({ userId: req.user.id, title: body.title, cover: body.cover || null, status: 0 });
    const saved = await this.repo.save(obj);
    return { id: saved.id, title: saved.title };
  }

  async update(req: Request, body: any) {
    const { id, title, cover, status } = body;
    const one = await this.repo.findOne({ where: { id, userId: req.user.id } });
    if (!one) throw new HttpException('not found', HttpStatus.NOT_FOUND);
    one.title = title ?? one.title;
    one.cover = cover ?? one.cover;
    if (status !== undefined && status !== null) one.status = Number(status);
    await this.repo.save(one);
    return true;
  }

  async delete(req: Request, body: any) {
    await this.repo.delete({ id: body.id, userId: req.user.id });
    return true;
  }
}
