import { buildSeedanceNativePayload, normalizeSeedanceRequest, type SeedanceVideoRequest } from './seedanceRequest';

export type { SeedanceTaskType, SeedanceMediaMeta, SeedanceContent, SeedanceVideoRequest } from './seedanceRequest';
export { seedanceContent as seedance25Content } from './seedanceRequest';

export function normalizeSeedance25Request(body: Record<string, any>): SeedanceVideoRequest {
  return normalizeSeedanceRequest(body, '2.5');
}

export function buildSeedance25Payload(input: SeedanceVideoRequest) {
  return buildSeedanceNativePayload(normalizeSeedance25Request(input));
}
