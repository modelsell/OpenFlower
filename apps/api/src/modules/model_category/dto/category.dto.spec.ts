import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ModelCategoryController } from '../category.controller';
import { CreateModelCategoryDto, UpdateModelCategoryDto } from './category.dto';

describe('Model category DTOs', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  });

  it('preserves model category fields for create requests', async () => {
    const payload = {
      name: '模型 · OpenAI & Anthropic（测试）',
      status: 1,
      sort: 10,
      icon: 'OpenAI',
    };

    const result = await pipe.transform(payload, {
      type: 'body',
      metatype: CreateModelCategoryDto,
      data: '',
    });

    expect(result).toEqual(payload);
  });

  it('preserves provided model category fields for update requests', async () => {
    const payload = { name: 'Anthropic', status: 0 };

    const result = await pipe.transform({ ...payload, id: 5, createdAt: '2026-01-01' }, {
      type: 'body',
      metatype: UpdateModelCategoryDto,
      data: '',
    });

    expect(result).toEqual(payload);
  });

  it('applies the DTOs to the actual controller request body parameters', () => {
    expect(Reflect.getMetadata('design:paramtypes', ModelCategoryController.prototype, 'create')).toEqual([CreateModelCategoryDto]);
    expect(Reflect.getMetadata('design:paramtypes', ModelCategoryController.prototype, 'update')).toEqual([Number, UpdateModelCategoryDto]);
  });

  it.each([null, 42, {}, '   ', '两\n行', '<b>分类</b>'])('rejects an invalid category name in create and update: %p', async (name) => {
    for (const metatype of [CreateModelCategoryDto, UpdateModelCategoryDto]) {
      await expect(pipe.transform({ name }, { type: 'body', metatype })).rejects.toBeInstanceOf(BadRequestException);
    }
  });
});
