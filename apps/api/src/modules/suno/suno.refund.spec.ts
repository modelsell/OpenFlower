import { SunoService } from './suno.service';

function repo(overrides: Record<string, jest.Mock> = {}) {
  return {
    update: jest.fn(async () => ({ affected: 1 })),
    ...overrides,
  } as any;
}

describe('SunoService refund accounting', () => {
  it('refunds failed music tasks by related balance logs', async () => {
    const sunoRepo = repo();
    const balanceService = {
      refundByRelatedId: jest.fn(async () => 10),
    };
    const service = new SunoService(
      sunoRepo,
      repo(),
      {} as any,
      {} as any,
      balanceService as any,
      {} as any,
    );

    await service.drawFailed({ id: 22, userId: 9 });

    expect(balanceService.refundByRelatedId).toHaveBeenCalledWith(9, 'suno_22');
    expect(sunoRepo.update).toHaveBeenCalledWith({ id: 22 }, { status: 4 });
  });
});
