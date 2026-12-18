// src/category/category.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GalleryCategoryEntity } from './category.entity';

@Injectable()
export class GalleryCategoryService {
  constructor(
    @InjectRepository(GalleryCategoryEntity)
    private categoryRepository: Repository<GalleryCategoryEntity>,
  ) {}

  async findAll(): Promise<GalleryCategoryEntity[]> {
    return this.categoryRepository.find({ where: { status: 1 }, order: { sort: 'DESC' } });
  }

  async adminFindAll(): Promise<GalleryCategoryEntity[]> {
    return this.categoryRepository.find();
  }

  async findOne(id: number): Promise<GalleryCategoryEntity> {
    return this.categoryRepository.findOne({ where: { id } });
  }

  async create(category: Partial<GalleryCategoryEntity>): Promise<GalleryCategoryEntity> {
    return this.categoryRepository.save(category);
  }

  async update(id: number, category: Partial<GalleryCategoryEntity>): Promise<void> {
    category.status = category.status === 1 ? 0 : 1;
    await this.categoryRepository.update(id, category);
  }

  async delete(id: number): Promise<void> {
    await this.categoryRepository.softDelete(id);
  }
}
