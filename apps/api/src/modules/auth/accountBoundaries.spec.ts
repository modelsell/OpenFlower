import { GUARDS_METADATA } from '@nestjs/common/constants';
import { SessionOnlyAuthGuard } from '../../common/auth/jwtAuth.guard';
import { AuthController } from './auth.controller';
import { sign } from 'jsonwebtoken';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { CanvasCommentsService } from '../canvas/comments/canvasComments.service';
import { ChatLogService } from '../chatLog/chatLog.service';
import { ConversationStore } from '../chatgpt/store';
import { VerificationService } from '../verification/verification.service';
import { UserService } from '../user/user.service';
import { UserStatusEnum } from '../../common/constants/user.constant';

describe('account and collaboration authorization contracts', () => {
  it('uses registered session authentication for account management without resolving a model provider', () => {
    const handlers = ['getInfo', 'verifyLocalEmail', 'updatePassword', 'updatePassByOther', 'updateUserPhone', 'sendBindPhoneCode', 'activateByInviteCode'] as const;
    for (const handler of handlers) {
      expect(Reflect.getMetadata(GUARDS_METADATA, AuthController.prototype[handler])).toEqual([SessionOnlyAuthGuard]);
    }
  });

  it('isolates conversation history by both owner and group, including repeated local IDs', async () => {
    const values = new Map();
    const cache = new ConversationStore({ store: values as any, namespace: 'test' });
    const one = cache.forConversation(7, 3);
    const two = cache.forConversation(8, 3);
    const otherGroup = cache.forConversation(7, 4);
    await one.setData({ id: 'fixture', role: 'user', text: 'first' });
    await two.setData({ id: 'fixture', role: 'user', text: 'second' });
    expect((await one.getData('fixture')).text).toBe('first');
    expect((await two.getData('fixture')).text).toBe('second');
    expect(await otherGroup.getData('fixture')).toBeUndefined();
    expect(values.has('fixture')).toBe(false);
  });

  it('reads comments only after the canvas read policy authorizes the request', async () => {
    const threads = { find: jest.fn(async () => []) };
    const access = { requireCommentRead: jest.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied')) };
    const svc = new CanvasCommentsService(threads as any, {} as any, {} as any, access as any);
    const reader: any = { user: { id: 11 }, query: {} };
    await expect(svc.listCommentsByCanvas(reader, { canvasId: 'fixture' })).resolves.toEqual({ threads: [], comments: [] });
    await expect(svc.listCommentsByCanvas(reader, { canvasId: 'fixture' })).rejects.toThrow('denied');
    expect(threads.find).toHaveBeenCalledTimes(1);
    expect(access.requireCommentRead).toHaveBeenCalledWith(11, 'fixture', undefined);
  });

  it('projects public gallery rows and requires the recommended flag', async () => {
    const repo = { findAndCount: jest.fn(async () => [[{ id: 1, model: 'fixture', type: 'paintCount', prompt: 'caption', answer: '/art', fileInfo: '{"width":2,"height":3,"privateField":"fixture"}', curIp: 'private' }], 1]) };
    const service = Object.assign(Object.create(ChatLogService.prototype), { chatLogEntity: repo });
    const publicRows = await service.querAllDrawLog({ page: 1 });
    expect(repo.findAndCount).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ rec: 1 }) }));
    expect(publicRows.rows[0]).not.toHaveProperty('curIp');
    expect(publicRows.rows[0].fileInfo).toEqual({ width: 2, height: 3, cosUrl: undefined });
  });

  it('does not consume a verification record until the valid code is accepted atomically', async () => {
    const record = { id: 11, type: 1, code: 43123456, used: 0, expiresAt: new Date(Date.now() + 50000) };
    const repo = { findOne: jest.fn(async () => record), update: jest.fn(async () => ({ affected: 1 })) };
    const svc = new VerificationService(repo as any, {} as any, {} as any);
    await expect(svc.verifyCode({ id: 11, code: 1 }, 1)).rejects.toThrow();
    expect(repo.update).not.toHaveBeenCalled();
    await expect(svc.verifyCode({ id: 11, code: record.code }, 1)).resolves.toEqual(record);
    expect(repo.update).toHaveBeenCalledWith(expect.objectContaining({ id: 11, type: 1, code: record.code, used: 0 }), { used: 1 });
  });

  it('checks account status, role and credential version even for a matching active Redis token', async () => {
    const account = { id: 1, role: 'viewer', status: UserStatusEnum.ACTIVE, sessionVersion: 2 };
    const token = sign({ id: 1, role: 'viewer', sv: 2 }, 'local-fixture', { expiresIn: 60 });
    const service = new RedisCacheService({ get: async () => token } as any, { getRepository: () => ({ findOne: async () => account }) } as any);
    await expect(service.checkTokenAuth(token, { user: { id: 1 } })).resolves.toBe(true);
    account.sessionVersion++;
    await expect(service.checkTokenAuth(token, { user: { id: 1 } })).rejects.toThrow();
    account.sessionVersion--;
    account.status = UserStatusEnum.LOCKED;
    await expect(service.checkTokenAuth(token, { user: { id: 1 } })).rejects.toThrow();
  });

  it('mails registration proof without enabling the password before verification', async () => {
    const repo = { findOne: jest.fn(async () => null), save: jest.fn(async (input) => ({ id: 3, ...input })) };
    const service = Object.assign(Object.create(UserService.prototype), { userEntity: repo,
      globalConfigService: { getConfigs: async () => '1' }, sendLocalEmailProof: jest.fn() });
    const req: any = { headers: {}, socket: {}, connection: {} };
    await service.createUserAndVerifycation({ email: 'pending@example.test', username: 'fixture', password: 'secret-fixture' }, req);
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ status: UserStatusEnum.PENDING, password: null, avatar: '/logo.svg' }));
    const [,browser, pendingHash] = service.sendLocalEmailProof.mock.calls[0];
    expect(browser).toBe(req);
    expect(pendingHash).toMatch(/^\$2/);
    expect(pendingHash).not.toBe('secret-fixture');
  });

  it('resets a password only with a live recovery digest bound to the intended account', async () => {
    const repo = { update: jest.fn().mockResolvedValueOnce({ affected: 1 }).mockResolvedValueOnce({ affected: 0 }) };
    const service = Object.assign(Object.create(UserService.prototype), { userEntity: repo });
    const handle = 'c'.repeat(64);
    await service.completePasswordReset(7, handle, 'local-fixture');
    const [where, patch] = repo.update.mock.calls[0];
    expect(where).toMatchObject({ id: 7, status: UserStatusEnum.ACTIVE });
    expect(where.resetDigest).not.toBe(handle);
    expect(patch).toMatchObject({ resetDigest: null, resetExpiresAt: null });
    expect(patch.password).not.toBe('local-fixture');
    await expect(service.completePasswordReset(7, handle, 'local-fixture')).rejects.toThrow();
  });
});
