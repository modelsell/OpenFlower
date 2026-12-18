export const DEFAULT_IMAGE_TASK_TIMEOUT_MS = 600_000;

export function resolveImageTaskTimeoutMs(configuredSeconds: unknown): number {
  const seconds = Number(configuredSeconds);
  return Number.isFinite(seconds) && seconds > 0
    ? seconds * 1000
    : DEFAULT_IMAGE_TASK_TIMEOUT_MS;
}
