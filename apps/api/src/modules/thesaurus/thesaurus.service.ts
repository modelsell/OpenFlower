// src/thesaurus/thesaurus.service.ts
import { Injectable, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ThesaurusEntity } from './thesaurus.entity';
import { Request } from 'express';

@Injectable()
export class ThesaurusService {
  constructor(
    @InjectRepository(ThesaurusEntity)
    private thesaurusRepository: Repository<ThesaurusEntity>,
  ) {}

  async findAll(@Query() params, status = 1) {
    const { page = 1, size = 10, category } = params;
    const Builder = this.thesaurusRepository.createQueryBuilder('thesaurus');
    status && Builder.where('status = :status', { status });
    Builder.orderBy('sort', 'DESC');
    Builder.skip((page - 1) * size);
    category && Builder.andWhere('category = :category', { category });
    const [list, total] = await Builder.take(size).getManyAndCount();
    return {
      list,
      total,
      page,
      size,
    };
  }

  async adminFindAll(): Promise<ThesaurusEntity[]> {
    return this.thesaurusRepository.find();
  }

  findOne(id: number): Promise<ThesaurusEntity> {
    return this.thesaurusRepository.findOne({ where: { id } });
  }

  create(thesaurus: Partial<ThesaurusEntity>): Promise<ThesaurusEntity> {
    return this.thesaurusRepository.save(thesaurus);
  }

  async update(id: number, thesaurus: Partial<ThesaurusEntity>): Promise<void> {
    thesaurus.status = thesaurus.status === 1 ? 0 : 1;
    await this.thesaurusRepository.update(id, thesaurus);
  }

  async delete(id: number): Promise<void> {
    await this.thesaurusRepository.softDelete(id);
  }
}
