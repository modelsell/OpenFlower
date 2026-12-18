// src/category/category.service.ts
import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { maxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { ModelCategoryEntity } from './category.entity';
import {
  CreateModelCategoryDto,
  MODEL_CATEGORY_NAME_MAX_LENGTH,
  MODEL_CATEGORY_NAME_MESSAGE,
  MODEL_CATEGORY_NAME_PATTERN,
  UpdateModelCategoryDto,
} from './dto/category.dto';

function validatedCategoryName(name: unknown) {
  const value = typeof name === 'string' ? name.trim() : '';
  return MODEL_CATEGORY_NAME_PATTERN.test(value) && maxLength(value, MODEL_CATEGORY_NAME_MAX_LENGTH) ? value : '';
}

@Injectable()
export class ModelCategoryService {
  constructor(
    @InjectRepository(ModelCategoryEntity)
    private categoryRepository: Repository<ModelCategoryEntity>,
  ) {}

  private normalizeName(name: string) {
    const value = validatedCategoryName(name);
    if (!value) throw new BadRequestException(MODEL_CATEGORY_NAME_MESSAGE);
    return value;
  }

  private normalizeIcon(icon?: string) {
    const value = String(icon || '').trim();
    if (value && !/^[A-Z][A-Za-z0-9]*(?:\.(?:Color|Mono|Text|TextCn|BrandColor))?$/.test(value)) {
      throw new HttpException('分类图标必须使用 LobeHub 标识，例如 OpenAI 或 Anthropic.Color', HttpStatus.BAD_REQUEST);
    }
    return value;
  }

  async findAll(): Promise<ModelCategoryEntity[]> {
    const categories = await this.categoryRepository.find({ where: { status: 1 }, order: { sort: 'DESC' } });
    return categories.filter(({ name }) => validatedCategoryName(name));
  }

  async adminFindAll(): Promise<ModelCategoryEntity[]> {
    return this.categoryRepository.find();
  }

  async findOne(id: number): Promise<ModelCategoryEntity> {
    const category = await this.categoryRepository.findOne({ where: { id, status: 1 } });
    return category && validatedCategoryName(category.name) ? category : null;
  }

  async create(category: CreateModelCategoryDto): Promise<ModelCategoryEntity> {
    const { name, sort, status, icon } = category;
    return this.categoryRepository.save(this.categoryRepository.create({
      name: this.normalizeName(name),
      sort,
      status,
      icon: this.normalizeIcon(icon),
    }));
  }

  async update(id: number, category: UpdateModelCategoryDto): Promise<void> {
    const { name, sort, status, icon } = category;
    if (name === undefined && sort === undefined && status === undefined && icon === undefined) {
      throw new BadRequestException('请提供要更新的分类字段');
    }
    await this.categoryRepository.update(id, {
      name: name === undefined ? undefined : this.normalizeName(name),
      sort,
      status,
      icon: icon === undefined ? undefined : this.normalizeIcon(icon),
    });
  }

  async delete(id: number): Promise<void> {
    await this.categoryRepository.softDelete(id);
  }
}
