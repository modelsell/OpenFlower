import { EventEmitter } from 'events';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { MediaTaskProgressService } from './mediaTaskProgress.service';
import { SunoController } from '../suno/suno.controller';
import { SunoService } from '../suno/suno.service';
import { lumaVideoController } from '../lumaVideo/lumaVideo.controller';
import { SessionOnlyAuthGuard } from '../../common/auth/jwtAuth.guard';
import { GUARDS_METADATA } from '@nestjs/common/constants';

function fixture(userId = 7) {
  const canvas = { requireCanvasMember: jest.fn().mockRejectedValue(new NotFoundException()) };
  const sessions = { checkTokenAuth: jest.fn().mockResolvedValue(true) };
  const progress = new MediaTaskProgressService(canvas as any, sessions as any);
  const req = { user: { id: userId, exp: Date.now() / 1000 + 60 }, headers: { authorization: 'Bearer synthetic' } } as any;
  const res: any = Object.assign(new EventEmitter(), {
    headersSent: false, writableEnded: false, flushHeaders: jest.fn(), write: jest.fn(),
    writeHead() { this.headersSent = true; },
    end() { this.writableEnded = true; },
  });
  const output = () => res.write.mock.calls.map(([s]) => s).join('');
  return { progress, sessions, req, res, canvas, output };
}

describe('authenticated media task progress', () => {
  test.each([SunoController, lumaVideoController])('both normal stream entry points require a current session', klass => {
    expect(Reflect.getMetadata(GUARDS_METADATA, klass.prototype.stream)).toContain(SessionOnlyAuthGuard);
  });

  test('owner and current shared canvas reader receive final media status', async () => {
    for (const reader of [7, 8]) {
      const f = fixture(reader);
      f.canvas.requireCanvasMember.mockResolvedValue(undefined);
      await f.progress.stream(f.req, f.res, 1, async () => ({ userId: 7, canvasId: 'room' }),
        async () => ({ state: 'completed', videoUrl: 'synthetic.mp4' }), 1);
      expect(f.output()).toContain('event: end');
      expect(f.output()).toContain('synthetic.mp4');
      expect(f.canvas.requireCanvasMember).toHaveBeenCalledTimes(reader === 7 ? 0 : 2);
    }
  });

  test('private or unshared tasks are rejected before queries, writes, or response headers', async () => {
    const f = fixture(8);
    const poll = jest.fn();
    await expect(f.progress.stream(f.req, f.res, 1, async () => ({ userId: 7, canvasId: 'room' }), poll, 1))
      .rejects.toThrow(NotFoundException);
    expect(poll).not.toHaveBeenCalled();
    expect(f.res.headersSent).toBe(false);
  });

  test('session replacement during a slow query suppresses its result', async () => {
    const f = fixture();
    const load = async () => ({ userId: 7 });
    await f.progress.stream(f.req, f.res, 1, load, async () => {
      f.sessions.checkTokenAuth.mockRejectedValue(new UnauthorizedException());
      return { state: 'completed', videoUrl: 'synthetic-secret' };
    }, 1);
    expect(f.output()).toContain('event: denied');
    expect(f.output()).not.toContain('synthetic-secret');
  });

  test('video collaborator can receive status without performing stale-task recovery writes', async () => {
    const f = fixture(8);
    f.canvas.requireCanvasMember.mockResolvedValue(undefined);
    const row = { userId: 7, canvasId: 'room', status: 'processing', updatedAt: new Date(0) };
    const repo = { findOne: jest.fn().mockResolvedValue(row), update: jest.fn() };
    const connection = { getEntity: () => repo };
    const runner = { run: jest.fn(), runForOwner: jest.fn() };
    const controller = new lumaVideoController(connection as any, {} as any, {} as any, runner as any, f.progress);
    f.res.write.mockImplementation(() => f.res.emit('close'));
    await controller.stream('1', f.res, f.req);
    expect(f.output()).toContain('processing');
    expect(runner.run).not.toHaveBeenCalled();
    expect(runner.runForOwner).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
    expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 1, isDelete: 0 } });
  });

  test('session loss before gated owner action stops the pending operation', async () => {
    const f = fixture();
    const mutate = jest.fn();
    await f.progress.stream(f.req, f.res, 1, async () => ({ userId: 7 }), async (_task, requireOwner) => {
      f.sessions.checkTokenAuth.mockRejectedValue(new UnauthorizedException());
      await requireOwner();
      mutate();
      return { state: 'completed' };
    }, 1);
    expect(mutate).not.toHaveBeenCalled();
    expect(f.output()).toContain('event: denied');
  });

  test('music detail retains recommended songs and denies another private task', async () => {
    const f = fixture(8);
    const service = { getProgressTask: jest.fn() };
    const controller = new SunoController(service as any, {} as any, {} as any, f.progress);
    service.getProgressTask.mockResolvedValue({ id: 1, userId: 7, rec: 0, type: 0, status: 3 });
    await expect(controller.getSunoDetail(f.req, { id: '1' })).rejects.toThrow(NotFoundException);
    service.getProgressTask.mockResolvedValue({ id: 1, userId: 7, rec: 1, status: 3 });
    await expect(controller.getSunoDetail(f.req, { id: '1' })).resolves.toMatchObject({ rec: 1 });
  });

  test('sibling music rows are scoped to the task owner, job and current or legacy canvas', async () => {
    const repo = { find: jest.fn().mockResolvedValue([]) };
    const service = new SunoService(repo as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    await service.getJobClips({ userId: 7, jobId: 12, canvasId: 'room' } as any);
    const query = repo.find.mock.calls[0][0];
    expect(query.where).toHaveLength(2);
    expect(query.where.every(where => where.userId === 7 && where.jobId === 12)).toBe(true);
    expect(query.where[1].canvasId).toBe('room');
  });
});
