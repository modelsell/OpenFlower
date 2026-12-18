// src/category/category.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoryEntity } from './category.entity';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(CategoryEntity)
    private categoryRepository: Repository<CategoryEntity>,
  ) {}

  async findAll(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({
      where: {
        status: 1,
        type: 'normal',
      },
      order: { sort: 'DESC' },
    });
  }

  async adminFindAll(): Promise<CategoryEntity[]> {
    return this.categoryRepository.find({
      where: {
        type: 'normal',
      },
    });
  }

  async findOne(id: number): Promise<CategoryEntity> {
    return this.categoryRepository.findOne({ where: { id } });
  }

  async create(category) {
    return this.categoryRepository.save(category);
  }

  async update(id: number, category: Partial<CategoryEntity>): Promise<void> {
    category.status = category.status === 1 ? 0 : 1;
    await this.categoryRepository.update(id, category);
  }

  async delete(id: number): Promise<void> {
    await this.categoryRepository.softDelete(id);
  }

  async querys(type: CateGory.type = 'normal') {
    const res = await this.categoryRepository.find({
      where: {
        type,
      },
    });
    return res;
  }

  getEntity() {
    return this.categoryRepository;
  }
}
