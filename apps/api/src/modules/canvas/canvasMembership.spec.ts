import { CanvasService } from './canvas.service';
import { CanvasProjectService } from './canvasProject.service';

describe('canvas and project permissions', () => {
  const req = { user: { id: 3 } } as any;
  function canvasService(src: any) {
    const service = Object.create(CanvasService.prototype);
    service.repo = { findOne: jest.fn().mockResolvedValue(src), save: jest.fn() };
    service.shareRepo = { findOne: jest.fn().mockResolvedValue(null) };
    service.projectRepo = { findOne: jest.fn().mockResolvedValue(null) };
    service.teamService = { isTeamMember: jest.fn().mockResolvedValue(false), getOwnerByCanvas: jest.fn().mockResolvedValue(2) };
    service.userBalanceService = { queryUserBalance: jest.fn() };
    service.ensureRedisYjs = jest.fn();
    service.createFromContent = jest.fn().mockResolvedValue({ canvasId: 'new' });
    return service;
  }

  test('requires membership to clone a private source', async () => {
    const service = canvasService({ canvasId: 'room', userId: 2, teamId: 8, teamShareActive: 1 });
    await expect(service.clone(req, { sourceCanvasId: 'room' })).rejects.toThrow('forbidden');
    expect(service.createFromContent).not.toHaveBeenCalled();
  });

  test('an active public share permits a copy in the reader’s own workspace', async () => {
    const service = canvasService({ canvasId: 'room', userId: 2, teamId: 8, shareActive: 1, shareId: 'public-fixture' });
    await expect(service.clone(req, { sourceCanvasId: 'room', share: 'public-fixture' })).resolves.toEqual({ canvasId: 'new' });
    expect(service.createFromContent.mock.calls[0].slice(4)).toEqual([0, 0]);
  });

  test('a former team member can only clone their canvas into their own workspace', async () => {
    const service = canvasService({ canvasId: 'room', userId: 3, teamId: 8, teamShareActive: 1, projectId: 6 });
    await expect(service.clone(req, { sourceCanvasId: 'room' })).resolves.toEqual({ canvasId: 'new' });
    expect(service.createFromContent.mock.calls[0].slice(4)).toEqual([0, 0]);
  });

  test('enabling team sharing requires membership in the existing team', async () => {
    const service = canvasService({ canvasId: 'room', userId: 3, teamId: 8, teamShareActive: 0 });
    await expect(service.updateTeamShare(req, { canvasId: 'room', active: true })).rejects.toThrow('forbidden');
    expect(service.teamService.isTeamMember).toHaveBeenCalledWith(8, 3);
    expect(service.repo.save).not.toHaveBeenCalled();
  });

  test('a canvas creator can read their canvas after leaving the team without receiving team account information', async () => {
    const service = canvasService({ canvasId: 'room', userId: 3, teamId: 8, teamShareActive: 1 });

    const detail = await service.detail(req, { canvasId: 'room' });

    expect(detail).toMatchObject({ canvasId: 'room', canEdit: true });
    expect(detail).not.toHaveProperty('teamBalance');
    expect(service.userBalanceService.queryUserBalance).not.toHaveBeenCalled();
  });

  test('a personal share returns canvas content without the owner wallet or private project metadata', async () => {
    const service = canvasService({ canvasId: 'room', userId: 2, canvasProjectId: 4, content: 'fixture' });
    service.shareRepo.findOne.mockResolvedValue({ active: 1 });
    service.projectRepo.findOne.mockResolvedValue({ id: 4, name: 'Private project', userId: 2 });

    const detail = await service.detail(req, { canvasId: 'room' });

    expect(detail).toMatchObject({ content: 'fixture', canvasProject: null, canEdit: true });
    expect(detail).not.toHaveProperty('teamBalance');
    expect(service.userBalanceService.queryUserBalance).not.toHaveBeenCalled();
  });

  test('a team member receives the displayed team balance and only accessible project details', async () => {
    const service = canvasService({ canvasId: 'room', userId: 2, teamId: 8, teamShareActive: 1, canvasProjectId: 4 });
    service.teamService.isTeamMember.mockResolvedValue(true);
    service.projectRepo.findOne
      .mockResolvedValueOnce({ id: 4, name: 'Another team project', userId: 2, teamId: 9, teamShareActive: 1 })
      .mockResolvedValueOnce({ id: 4, name: 'Shared project', userId: 2, teamId: 8, teamShareActive: 1 });
    service.userBalanceService.queryUserBalance.mockResolvedValue({
      sumDrawMjCount: 11, memberDrawMjCount: 6, expirationTime: '2026-12-31', useModel4Token: 42, packageId: 17,
    });

    const detail = await service.detail(req, { canvasId: 'room' });
    expect(detail.canvasProject).toBeNull();
    expect(detail.teamBalance).toEqual({ sumDrawMjCount: 11, memberDrawMjCount: 6, expirationTime: '2026-12-31' });
    const withSharedProject = await service.detail(req, { canvasId: 'room' });
    expect(withSharedProject.canvasProject).toEqual({ id: 4, name: 'Shared project' });
  });

  test('authorizes team projects and source canvas moves before returning or changing records', async () => {
    const projects = { create: jest.fn(), createQueryBuilder: jest.fn(), save: jest.fn() };
    const canvases = { findOneBy: jest.fn().mockResolvedValue(null), findOne: jest.fn().mockResolvedValue({ teamId: 8 }), save: jest.fn() };
    const teams = { isTeamMember: jest.fn().mockResolvedValue(false) };
    const service = new CanvasProjectService(projects as any, canvases as any, teams as any);
    await expect(service.create(3, { name: 'fixture', teamId: 8 })).rejects.toThrow();
    await expect(service.list(3, 8)).rejects.toThrow();
    await expect(service.moveCanvas(3, 'room', null)).rejects.toThrow();
    expect(projects.create).not.toHaveBeenCalled();
    expect(projects.save).not.toHaveBeenCalled();
    expect(canvases.save).not.toHaveBeenCalled();
  });
});
