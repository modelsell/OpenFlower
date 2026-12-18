import * as crypto from 'crypto';

export function genYidunSignature(secretKey: string, params: Record<string, string>) {
  const signText =
    Object.keys(params)
      .filter((key) => key !== 'signature')
      .sort()
      .map((key) => `${key}${params[key]}`)
      .join('') + secretKey;
  return crypto.createHash('md5').update(Buffer.from(signText, 'utf8')).digest('hex');
}

export function generateYidunNonce() {
  return crypto.randomBytes(16).toString('hex');
}

export function parseYidunResponse(data) {
  if (typeof data !== 'string') return data || {};
  try {
    return JSON.parse(data);
  } catch (error) {
    return { message: data };
  }
}
