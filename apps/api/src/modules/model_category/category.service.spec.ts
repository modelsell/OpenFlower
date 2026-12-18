import { BadRequestException, HttpException } from '@nestjs/common';
import { ModelCategoryService } from './category.service';

describe('ModelCategoryService', () => {
  const repo = {
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
    update: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };
  const service = new ModelCategoryService(repo as any);

  beforeEach(() => jest.clearAllMocks());

  it('accepts a LobeHub icon identifier', async () => {
    await expect(service.create({ name: 'OpenAI', icon: 'OpenAI', status: 1 })).resolves.toMatchObject({ icon: 'OpenAI' });
  });

  it('rejects category icon URLs', async () => {
    await expect(service.create({ name: 'OpenAI', icon: 'https://example.com/openai.png', status: 1 })).rejects.toBeInstanceOf(HttpException);
  });

  it('rejects markup on create and update before calling the repository', async () => {
    const name = '<b>分类</b>';

    await expect(service.create({ name })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update(4, { name })).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.create).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('persists only editable fields and uses the path ID for a partial update', async () => {
    const metadata = { id: 42, deletedAt: '2026-01-01', createdAt: '2026-01-01' };

    await service.create({ ...metadata, name: '  模型 · OpenAI & Anthropic（测试）  ', sort: 2, status: 1, icon: 'OpenAI' });
    expect(repo.create).toHaveBeenCalledWith({ name: '模型 · OpenAI & Anthropic（测试）', sort: 2, status: 1, icon: 'OpenAI' });

    await service.update(4, { ...metadata, status: 0 });
    expect(repo.update).toHaveBeenCalledWith(4, { name: undefined, sort: undefined, status: 0, icon: undefined });
    await expect(service.update(4, metadata as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.update).toHaveBeenCalledTimes(1);
  });

  it('keeps legacy names with markup in the admin list only', async () => {
    const valid = { id: 1, name: 'Anthropic', status: 1 };
    const legacy = { id: 2, name: '<b>示例</b>', status: 1 };
    repo.find.mockResolvedValue([valid, legacy]);
    repo.findOne.mockResolvedValueOnce(legacy).mockResolvedValueOnce(null).mockResolvedValueOnce(valid);

    await expect(service.findAll()).resolves.toEqual([valid]);
    expect(repo.find).toHaveBeenCalledWith({ where: { status: 1 }, order: { sort: 'DESC' } });
    await expect(service.adminFindAll()).resolves.toEqual([valid, legacy]);
    await expect(service.findOne(2)).resolves.toBeNull();
    await expect(service.findOne(3)).resolves.toBeNull();
    expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 3, status: 1 } });
    await expect(service.findOne(1)).resolves.toEqual(valid);
  });
});
