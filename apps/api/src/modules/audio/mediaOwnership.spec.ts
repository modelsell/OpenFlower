import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { authorizedAudioFile, privateAudioLink, savePrivateAudio } from './privateMedia';
import { resolveMediaPayer } from '../team/mediaPayer';
import { VideoEnhanceService } from '../video-enhance/video-enhance.service';
import { MidjourneyService } from '../midjourney/midjourney.service';
import { MjBatchService } from '../mj-batch/mj-batch.service';

describe('private audio playback', () => {
  it('issues expiring links to the owner and writes a private file outside the public directory', async () => {
    const dir = await fs.mkdtemp(join(tmpdir(), 'openflower-audio-test-'));
    const previousDir = process.env.OPENFLOWER_PRIVATE_MEDIA_DIR;
    const previousSecret = process.env.JWT_SECRET;
    process.env.OPENFLOWER_PRIVATE_MEDIA_DIR = dir;
    process.env.JWT_SECRET = 'local-test-signing-secret';
    try {
      const media = await savePrivateAudio(7, 'sample.wav', Buffer.from('unit-test'));
      expect(() => privateAudioLink(media.url, 8)).toThrow();
      const url = new URL(privateAudioLink(media.url, 7), 'https://example.test');
      const key = url.pathname.split('/').pop(), exp = url.searchParams.get('exp'), sig = url.searchParams.get('sig');
      const file = authorizedAudioFile(key, exp, sig);
      expect((await fs.stat(file.path)).mode & 0o777).toBe(0o600);
      expect(await fs.readFile(file.path, 'utf8')).toBe('unit-test');
      expect(() => authorizedAudioFile(key, exp, '0'.repeat(64))).toThrow();
      expect(() => authorizedAudioFile(key, '1', sig)).toThrow();
    } finally {
      if (previousDir === undefined) delete process.env.OPENFLOWER_PRIVATE_MEDIA_DIR; else process.env.OPENFLOWER_PRIVATE_MEDIA_DIR = previousDir;
      if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

describe('media identity and billing', () => {
  it('checks canvas access before resolving the payer and charges a personal collaborator directly', async () => {
    const canvas = { teamId: 2, teamShareActive: 0, title: 'Test' };
    const repo = { findOne: jest.fn(async () => canvas) };
    const teams = { getOwnerByCanvas: jest.fn(async () => 99), isTeamMember: jest.fn(async () => true) };
    const access = { requireCanvasMember: jest.fn().mockRejectedValueOnce(new Error('denied')).mockResolvedValue(undefined) };
    await expect(resolveMediaPayer(3, 'test', repo as any, teams as any, access as any)).rejects.toThrow();
    expect(teams.getOwnerByCanvas).not.toHaveBeenCalled();
    expect((await resolveMediaPayer(3, 'test', repo as any, teams as any, access as any)).payer).toBe(3);
    canvas.teamShareActive = 1;
    expect((await resolveMediaPayer(3, 'test', repo as any, teams as any, access as any)).payer).toBe(99);
    teams.isTeamMember.mockResolvedValueOnce(false);
    expect((await resolveMediaPayer(3, 'test', repo as any, teams as any, access as any)).payer).toBe(3);
  });

  it('checks stored video ownership before a provider lookup or cached response', async () => {
    const lookup = jest.fn().mockResolvedValue(null);
    const provider = { getAsyncJobResultWithOptions: jest.fn() };
    const service = Object.assign(Object.create(VideoEnhanceService.prototype), {
      canvasRepo: { manager: { getRepository: () => ({ findOne: lookup }) } },
      viapiClient: provider, resultCache: new Map([['local-job', { videoUrl: 'cached' }]]),
    });
    await expect(service.getResult(8, 'local-job')).rejects.toMatchObject({ status: 404 });
    expect(lookup.mock.calls[0][0].where).toEqual({ jobId: 'local-job', userId: 8 });
    expect(provider.getAsyncJobResultWithOptions).not.toHaveBeenCalled();
  });

  it('requires current sharing to inspect a non-owner draw and checks the owner for downloads', async () => {
    const canvasAccess = { requireCanvasMember: jest.fn().mockRejectedValue(new Error('unshared')) };
    const draws = Object.assign(Object.create(MidjourneyService.prototype), {
      midjourneyEntity: { findOne: jest.fn().mockResolvedValue({ userId: 7, canvasId: 'canvas' }) }, canvasAccess,
    });
    await expect(draws.requireReadableDraw(8, { id: 2 })).rejects.toThrow();
    expect(canvasAccess.requireCanvasMember).toHaveBeenCalledWith(8, 'canvas');
    const scoped = { findOne: jest.fn().mockResolvedValue(null) };
    const batch = Object.assign(Object.create(MjBatchService.prototype), { batchTaskRepo: scoped, privateBucket: jest.fn() });
    await expect(batch.downloadBatchTask(3, 8)).rejects.toThrow();
    expect(scoped.findOne.mock.calls[0][0].where).toEqual({ id: 3, userId: 8 });
    expect(batch.privateBucket).not.toHaveBeenCalled();
  });
});
