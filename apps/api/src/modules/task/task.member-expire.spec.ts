import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { UserEntity } from '../user/user.entity';
import { TaskService } from './task.service';

function createRepo(overrides: Partial<Record<string, jest.Mock>> = {}) {
  return {
    find: jest.fn(),
    update: jest.fn(),
    save: jest.fn(),
    ...overrides,
  } as any;
}

describe('TaskService member expiration accounting', () => {
  it('writes MEMBER_EXPIRE ledger rows before clearing member balances', async () => {
    const expiredUser = {
      id: 10,
      userId: 42,
      packageId: 7,
      memberModel3Count: 0,
      memberModel4Count: 2,
      memberDrawMjCount: 50,
      expirationTime: new Date('2026-01-01T00:00:00Z'),
    };
    const userBalanceRepo = createRepo({
      find: jest.fn(async () => [expiredUser]),
      update: jest.fn(async () => ({ affected: 1 })),
    });
    const balanceLogRepo = createRepo({
      save: jest.fn(async (row) => row),
    });
    const manager = {
      findOne: jest.fn(async type => type === UserEntity ? { id: expiredUser.userId } : expiredUser),
      update: (_type, id, patch) => userBalanceRepo.update({ id }, patch),
      save: (_type, row) => balanceLogRepo.save(row),
    };
    userBalanceRepo.manager = { transaction: jest.fn(work => work(manager)) };
    const service = new (TaskService as any)(userBalanceRepo, balanceLogRepo, {} as any, {} as any);

    await service.checkUserMemerExpire();
    expect(manager.findOne).toHaveBeenCalledWith(UserEntity, expect.objectContaining({ lock: { mode: 'pessimistic_write' } }));
    expect(manager.findOne).toHaveBeenCalledWith(UserBalanceEntity, expect.objectContaining({ lock: { mode: 'pessimistic_write' } }));

    expect(balanceLogRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      userId: 42,
      type: 'MEMBER_EXPIRE',
      amount: -2,
      balanceType: 'memberModel4Count',
    }));
    expect(balanceLogRepo.save).toHaveBeenCalledWith(expect.objectContaining({
      userId: 42,
      type: 'MEMBER_EXPIRE',
      amount: -50,
      balanceType: 'memberDrawMjCount',
    }));
    expect(userBalanceRepo.update).toHaveBeenCalledWith(
      { id: 10 },
      { expirationTime: null, packageId: 0, memberModel3Count: 0, memberModel4Count: 0, memberDrawMjCount: 0 },
    );
  });
  it('keeps a renewal completed after the candidate lookup', async () => {
    const manager = {
      findOne: jest.fn(async type => type === UserEntity ? { id: 42 } : null),
      update: jest.fn(), save: jest.fn(),
    };
    const repo = createRepo({ find: jest.fn(async () => [{ id: 10, userId: 42 }]) });
    repo.manager = { transaction: jest.fn(work => work(manager)) };
    const service = new (TaskService as any)(repo, createRepo(), {}, {});
    await service.checkUserMemerExpire();
    expect(manager.findOne).toHaveBeenCalledWith(UserBalanceEntity, expect.objectContaining({
      where: { id: 10, expirationTime: expect.anything() }, lock: { mode: 'pessimistic_write' },
    }));
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });

});
