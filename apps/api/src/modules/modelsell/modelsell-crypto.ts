import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

function encryptionKey(): Buffer {
  const configured = String(process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY || '').trim();
  if (!configured) throw new Error('MODELSELL_CREDENTIAL_ENCRYPTION_KEY is required');
  const decoded = Buffer.from(configured, 'base64');
  return decoded.length === 32 ? decoded : createHash('sha256').update(configured).digest();
}

export function encryptModelsellApiKey(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString('base64')).join('.');
}

export function decryptModelsellApiKey(payload: string): string {
  const [iv, tag, ciphertext] = String(payload || '').split('.').map((part) => Buffer.from(part, 'base64'));
  if (!iv || !tag || !ciphertext) throw new Error('Invalid credential payload');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}
