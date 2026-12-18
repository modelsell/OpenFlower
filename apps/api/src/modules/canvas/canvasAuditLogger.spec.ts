import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { CanvasAuditLogger } from './canvasAuditLogger';

describe('CanvasAuditLogger', () => {
  let cwd: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'canvas-audit-'));
    process.chdir(cwd);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(cwd, { recursive: true, force: true });
  });

  test('writes normal events only to the full audit log', () => {
    CanvasAuditLogger.write('save_health', { decision: 'allow', reason: 'ok' });

    expect(fs.readFileSync(path.join(cwd, 'logs', 'canvas-audit.log'), 'utf8')).toContain('"decision":"allow"');
    expect(fs.existsSync(path.join(cwd, 'logs', 'canvas-audit-abnormal.log'))).toBe(false);
  });

  test('mirrors quarantine events to the abnormal audit log', () => {
    CanvasAuditLogger.write('save_health', {
      decision: 'quarantine',
      reason: 'node_drop_without_intent',
      canvasId: 'c1',
    });

    const abnormal = fs.readFileSync(path.join(cwd, 'logs', 'canvas-audit-abnormal.log'), 'utf8');
    expect(abnormal).toContain('"decision":"quarantine"');
    expect(abnormal).toContain('"reason":"node_drop_without_intent"');
  });
});
