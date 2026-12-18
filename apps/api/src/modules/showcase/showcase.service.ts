// src/thesaurus/thesaurus.service.ts
import { Injectable, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShowcaseEntity } from './showcase.entity';
import { Request } from 'express';

@Injectable()
export class ShowcaseService {
  constructor(
    @InjectRepository(ShowcaseEntity)
    private ShowcaseRepository: Repository<ShowcaseEntity>,
  ) {}

  async findAll(@Query() params) {
    const { page = 1, size = 10, category_code } = params;
    const Builder = this.ShowcaseRepository.createQueryBuilder('showcase');
    category_code && Builder.andWhere('category_code = :category_code', { category_code });
    Builder.skip((page - 1) * size);
    const [list, total] = await Builder.take(size).getManyAndCount();
    return {
      list,
      total,
      page,
      size,
    };
  }

  async adminFindAll(): Promise<ShowcaseEntity[]> {
    return this.ShowcaseRepository.find();
  }

  findOne(id: number): Promise<ShowcaseEntity> {
    return this.ShowcaseRepository.findOne({ where: { id } });
  }

  create(thesaurus: Partial<ShowcaseEntity>): Promise<ShowcaseEntity> {
    return this.ShowcaseRepository.save(thesaurus);
  }

  async update(id: number, thesaurus: Partial<ShowcaseEntity>): Promise<void> {
    await this.ShowcaseRepository.update(id, thesaurus);
  }

  async delete(id: number): Promise<void> {
    await this.ShowcaseRepository.softDelete(id);
  }
}
