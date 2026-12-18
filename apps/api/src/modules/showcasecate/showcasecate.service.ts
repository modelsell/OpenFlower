// src/thesaurus/thesaurus.service.ts
import { Injectable, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShowcasecateEntity } from './showcasecate.entity';
import { Request } from 'express';

@Injectable()
export class ShowcasecateService {
  constructor(
    @InjectRepository(ShowcasecateEntity)
    private ShowcasecateRepository: Repository<ShowcasecateEntity>,
  ) {}

  async findAll(@Query() params) {
    const { page = 1, size = 50, category } = params;
    const Builder = this.ShowcasecateRepository.createQueryBuilder('Showcasecate');
    category && Builder.andWhere('category = :category', { category });
    const [list, total] = await Builder.take(size).getManyAndCount();
    return {
      list,
      total,
      page,
      size,
    };
  }

  async adminFindAll(): Promise<ShowcasecateEntity[]> {
    return this.ShowcasecateRepository.find();
  }

  findOne(id: number): Promise<ShowcasecateEntity> {
    return this.ShowcasecateRepository.findOne({ where: { id } });
  }

  create(thesaurus: Partial<ShowcasecateEntity>): Promise<ShowcasecateEntity> {
    return this.ShowcasecateRepository.save(thesaurus);
  }

  async update(id: number, thesaurus: Partial<ShowcasecateEntity>): Promise<void> {
    await this.ShowcasecateRepository.update(id, thesaurus);
  }

  async delete(id: number): Promise<void> {
    await this.ShowcasecateRepository.softDelete(id);
  }
}
