import { Logger } from '@nestjs/common';
import { CanvasService } from './canvas.service';

function makeQueryBuilder(rows: any[]) {
  return {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(
      () => new Promise((resolve) => setTimeout(() => resolve([rows, rows.length]), 320)),
    ),
  };
}

function makeService(rows: any[]) {
  const qb = makeQueryBuilder(rows);
  const repo: any = {
    createQueryBuilder: jest.fn().mockReturnValue(qb),
  };
  const userRepo: any = {
    find: jest.fn().mockResolvedValue([{ id: 42, username: 'jie' }]),
  };
  const teamRepo: any = {
    findOne: jest.fn().mockResolvedValue({ id: 1, ownerId: 42 }),
  };
  const teamService: any = {
    isTeamMember: jest.fn().mockResolvedValue(true),
    teamRepo,
  };
  const service: any = new (CanvasService as any)(
    repo,
    {},
    {},
    {},
    userRepo,
    {},
    {},
    {},
    {},
    {},
    teamService,
    {},
    {},
    {},
    {},
    {},
    {},
  );
  return { service, qb };
}

describe('CanvasService listByTeam slow diagnostics', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('logs segmented timings for slow listByTeam requests', async () => {
    const rows = [{
      id: 1,
      canvasId: 'canvas-1',
      title: 'Canvas',
      updatedAt: new Date('2026-01-01'),
      createdAt: new Date('2026-01-01'),
      userId: 42,
      teamId: 1,
    }];
    const { service } = makeService(rows);
    const warnSpy = jest.spyOn(Logger, 'warn').mockImplementation(() => undefined as any);

    const result = await service.listByTeam({ user: { id: 42 } } as any, { teamId: 1, page: 1, size: 100 });

    expect(result.rows).toHaveLength(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const [message, contextName] = warnSpy.mock.calls[0];
    expect(contextName).toBe('CanvasService');
    expect(String(message)).toContain('canvas_list_team_slow');
    expect(String(message)).toContain('userId=42');
    expect(String(message)).toContain('teamId=1');
    expect(String(message)).toContain('size=100');
    expect(String(message)).toContain('isMemberMs=');
    expect(String(message)).toContain('teamFindMs=');
    expect(String(message)).toContain('canvasQueryMs=');
    expect(String(message)).toContain('ownerFindMs=');
  });
});
