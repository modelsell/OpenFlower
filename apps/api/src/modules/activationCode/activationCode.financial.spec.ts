import { ActivationCodeService } from './activationCode.service';
import { ActivationCodeEntity } from './activationCode.entity';
import { UserEntity } from '../user/user.entity';
import { UserStatusEnum } from '@/common/constants/user.constant';

function setup(statuses: number[]) {
  const users = statuses.map((status, index) => ({ id: index + 1, status, username: 'test' }));
  const code = { id: 4, code: 'approved', usedCount: 0, totalCount: 1, status: 1, taskUserId: null, taskReviewerId: null };
  const manager = {
    findOne: jest.fn(async (type, query) => type === UserEntity ? users.find(row => row.id === query.where.id) : code),
    update: jest.fn(async (type, where, patch) => Object.assign(type === ActivationCodeEntity ? code : users.find(row => row.id === where.id), patch)),
  };
  let queue: Promise<unknown> = Promise.resolve();
  const repo = { manager: { transaction: fn => { const operation = queue.then(() => fn(manager)); queue = operation.catch(() => undefined); return operation; } } };
  return { users, code, manager, service: new ActivationCodeService(repo as any, {} as any) };
}

describe('atomic account activation', () => {
  it('grants a single-use code to one of two pending accounts', async () => {
    const test = setup([UserStatusEnum.PENDING, UserStatusEnum.PENDING]);
    const results = await Promise.allSettled([1, 2].map(id => test.service.useActivationCode('approved', id)));
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(test.users.filter(user => user.status === UserStatusEnum.ACTIVE)).toHaveLength(1);
    expect(test.code.usedCount).toBe(1);
    expect(test.manager.findOne).toHaveBeenCalledWith(ActivationCodeEntity, expect.objectContaining({ lock: { mode: 'pessimistic_write' } }));
  });
  it.each([UserStatusEnum.LOCKED, UserStatusEnum.BLACKLISTED])('does not activate status %i or consume quota', async status => {
    const test = setup([status]);
    await expect(test.service.useActivationCode('approved', 1)).rejects.toThrow();
    expect(test.users[0].status).toBe(status);
    expect(test.code.usedCount).toBe(0);
  });
  it('only accepts an approved task reward belonging to the claimant', async () => {
    const test = setup([UserStatusEnum.PENDING]);
    Object.assign(test.code, { taskUserId: 7, batchName: '用户任务奖励(24H)', taskReviewerId: 11 });
    await expect(test.service.useActivationCode('approved', 1)).rejects.toThrow();
    test.code.taskUserId = 1;
    test.code.taskReviewerId = null;
    await expect(test.service.useActivationCode('approved', 1)).rejects.toThrow();
    expect(test.code.usedCount).toBe(0);
  });
});
