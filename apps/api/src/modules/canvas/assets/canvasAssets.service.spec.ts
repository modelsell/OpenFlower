import { CanvasAssetsService } from './canvasAssets.service';

describe('canvas asset sharing', () => {
  const request = { user: { id: 4 } } as any;
  const asset = { url: 'https://media.example.test/asset.png', isPublic: 0 };

  function fixture(isMember = false) {
    const repo = { create: jest.fn((record) => record), save: jest.fn(async (record) => record) };
    const teams = { isTeamMember: jest.fn().mockResolvedValue(isMember) };
    const service = new CanvasAssetsService(repo as any, teams as any);
    return { service, repo, teams };
  }

  test.each([undefined, 0])('keeps personal assets private when the team ID is %s', async (teamId) => {
    const { service, repo, teams } = fixture();
    await expect(service.create(request, { ...asset, teamId })).resolves.toMatchObject({ teamId: null, isPublic: 0 });
    expect(teams.isTeamMember).not.toHaveBeenCalled();
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ teamId: null }));
  });

  test('accepts an explicit team only when the author belongs to it', async () => {
    const member = fixture(true);
    const nonMember = fixture();
    await expect(member.service.create(request, { ...asset, teamId: 7 })).resolves.toMatchObject({ teamId: 7, isPublic: 0 });
    await expect(nonMember.service.create(request, { ...asset, teamId: 7 })).rejects.toThrow('not_team_member');
    expect(member.teams.isTeamMember).toHaveBeenCalledWith(7, 4);
    expect(nonMember.repo.save).not.toHaveBeenCalled();
  });
});
