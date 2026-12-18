import { DEFAULT_IMAGE_TASK_TIMEOUT_MS, resolveImageTaskTimeoutMs } from './imageTaskTimeout';

describe('image task timeout', () => {
  it('defaults image queue and polling to 600 seconds', () => {
    expect(DEFAULT_IMAGE_TASK_TIMEOUT_MS).toBe(600_000);
    expect(resolveImageTaskTimeoutMs(undefined)).toBe(600_000);
    expect(resolveImageTaskTimeoutMs('')).toBe(600_000);
    expect(resolveImageTaskTimeoutMs(0)).toBe(600_000);
  });

  it('keeps an explicit positive timeout in seconds', () => {
    expect(resolveImageTaskTimeoutMs('900')).toBe(900_000);
  });
});
