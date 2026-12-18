import { SunoService } from './suno.service';

describe('SunoService user deletion', () => {
  function createService(sunoEntity: any) {
    return new SunoService(sunoEntity, {} as any, {} as any, {} as any, {} as any, {} as any);
  }

  it('soft deletes only a music record owned by the current user', async () => {
    const sunoEntity: any = {
      findOne: jest.fn().mockResolvedValue({ id: 12, userId: 7, status: 3 }),
      softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    await expect(createService(sunoEntity).deleteSuno({ user: { id: 7 } } as any, { id: 12 })).resolves.toEqual({ message: '删除成功' });

    expect(sunoEntity.findOne).toHaveBeenCalledWith({ where: { id: 12, userId: 7 } });
    expect(sunoEntity.softDelete).toHaveBeenCalledWith({ id: 12, userId: 7 });
  });

  it('rejects a missing or another user music record', async () => {
    const sunoEntity: any = { findOne: jest.fn().mockResolvedValue(null), softDelete: jest.fn() };

    await expect(createService(sunoEntity).deleteSuno({ user: { id: 7 } } as any, { id: 99 })).rejects.toThrow('不存在或无权删除');

    expect(sunoEntity.softDelete).not.toHaveBeenCalled();
  });

  it('does not delete queued or processing music', async () => {
    const sunoEntity: any = { findOne: jest.fn().mockResolvedValue({ id: 13, userId: 7, status: 2 }), softDelete: jest.fn() };

    await expect(createService(sunoEntity).deleteSuno({ user: { id: 7 } } as any, { id: 13 })).rejects.toThrow('正在执行中');

    expect(sunoEntity.softDelete).not.toHaveBeenCalled();
  });
});
