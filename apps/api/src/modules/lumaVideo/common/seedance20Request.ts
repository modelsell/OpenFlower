import { buildSeedanceNativePayload, normalizeSeedanceRequest, type SeedanceVideoRequest } from './seedanceRequest';

export function normalizeSeedance20Request(body: Record<string, any>): SeedanceVideoRequest {
  return normalizeSeedanceRequest(body, '2.0');
}

export function buildSeedance20Payload(input: SeedanceVideoRequest) {
  const request = normalizeSeedance20Request(input);
  return buildSeedanceNativePayload({ ...request, watermark: request.watermark ?? false });
}
