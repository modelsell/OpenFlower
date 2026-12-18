import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('video provider status checks', () => {
  const queueSource = readFileSync(resolve(__dirname, 'queue.service.ts'), 'utf8');

  it('bypasses platform provider switches when the user supplies a credential', () => {
    expect(queueSource).toContain('const usesUserCredential = this.modelsellJobRunner.hasCurrentCredential()');

    const statusKeys = [
      'lumaStatus',
      'lumaBigModelStatus',
      'lumaRunwayModelStatus',
      'minimaxStatus',
      'kelingStatus',
      'lumaPikaModelStatus',
      'sora2Status',
      'veoStatus',
      'wanStatus',
      'seedanceStatus',
      'viduStatus',
    ];

    for (const statusKey of statusKeys) {
      expect(queueSource).toContain(`if (!usesUserCredential && ${statusKey} == '0')`);
    }
  });

  it('preserves Kling 3.0 Turbo durations from 3 to 15 seconds', () => {
    expect(queueSource).toContain("const isKlingTurbo = uiModel === 'kling-3.0-turbo'");
    expect(queueSource).toContain('seconds >= 3 && seconds <= 15');
    expect(queueSource).toContain("String(seconds)");
  });
});
