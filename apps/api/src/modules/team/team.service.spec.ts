import { Logger } from '@nestjs/common';
import { TeamService } from './team.service';

describe('TeamService member profiles', () => {
  test('returns the roster without contact information on both member lists', async () => {
    const member = { id: 1, userId: 2, role: 'member', createdAt: new Date('2026-01-01') };
    const teamRepo = { findOne: jest.fn().mockResolvedValue({ id: 5 }) };
    const memberRepo = { find: jest.fn().mockResolvedValue([member]) };
    const userRepo = {
      find: jest.fn().mockResolvedValue([{ id: 2, username: 'Member', avatar: 'avatar.png', email: 'member@example.test', phone: '123456789' }]),
    };
    const service = new TeamService(teamRepo as any, memberRepo as any, userRepo as any);
    const expected = { rows: [{ ...member, user: { id: 2, username: 'Member', avatar: 'avatar.png' } }] };

    await expect(service.members({ user: { id: 7 } } as any)).resolves.toEqual(expected);
    await expect(service.adminMembers({ teamId: 5 })).resolves.toEqual(expected);
    expect(userRepo.find).toHaveBeenCalledWith(expect.objectContaining({
      select: { id: true, username: true, avatar: true },
    }));
  });
});

describe('TeamService slow diagnostics', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('logs segmented timings for slow myJoined requests', async () => {
    const memberRepo = {
      find: jest.fn().mockResolvedValue([{ teamId: 1, role: 'owner', createdAt: new Date('2026-01-01') }]),
    };
    const teamRepo = {
      find: jest.fn(
        () => new Promise((resolve) => setTimeout(() => resolve([{ id: 1, name: 'Team', ownerId: 42 }]), 320)),
      ),
    };
    const userRepo = {
      find: jest.fn().mockResolvedValue([{ id: 42, username: 'jie', avatar: 'avatar.png' }]),
    };
    const service = new TeamService(teamRepo as any, memberRepo as any, userRepo as any);
    const warnSpy = jest.spyOn(Logger, 'warn').mockImplementation(() => undefined as any);

    const result = await service.myJoined({ user: { id: 42 } } as any);

    expect(result.rows).toHaveLength(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const [message, contextName] = warnSpy.mock.calls[0];
    expect(contextName).toBe('TeamService');
    expect(String(message)).toContain('team_my_joined_slow');
    expect(String(message)).toContain('userId=42');
    expect(String(message)).toContain('memberFindMs=');
    expect(String(message)).toContain('teamFindMs=');
    expect(String(message)).toContain('ownerFindMs=');
  });
});
