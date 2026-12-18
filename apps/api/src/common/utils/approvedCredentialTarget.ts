import { BadRequestException } from '@nestjs/common';
import { normalizeTrustedHttpTarget } from './publicHttpTarget';

const modelsellOrigins = [
  'https://modelsell.com', 'https://www.modelsell.com', 'https://api.modelsell.com',
  'https://modelsell.cc', 'https://www.modelsell.cc', 'https://api.modelsell.cc', 'https://api-hk.modelsell.cc',
];
const defaultOrigins = {
  modelsell: modelsellOrigins,
  custom: [...modelsellOrigins, 'https://api.openai.com', 'https://api.anthropic.com', 'https://api.deepseek.com', 'https://generativelanguage.googleapis.com'],
  audio: modelsellOrigins,
  suno: modelsellOrigins,
  chevereto: [] as string[],
  mimo: ['https://api.xiaomimimo.com'],
};
const environmentKeys = {
  modelsell: 'OPENFLOWER_MODELSELL_ORIGINS',
  custom: 'OPENFLOWER_CUSTOM_API_ORIGINS',
  audio: 'OPENFLOWER_AUDIO_ORIGINS',
  suno: 'OPENFLOWER_SUNO_ORIGINS',
  chevereto: 'OPENFLOWER_CHEVERETO_ORIGINS',
  mimo: 'OPENFLOWER_MIMO_ORIGINS',
};

// Production trust is controlled by the operator independently of editable database rows.
export function approvedCredentialTarget(input: string, scope: keyof typeof defaultOrigins, env = process.env): string {
  const normalized = normalizeTrustedHttpTarget(input);
  if (env.NODE_ENV !== 'production') return normalized;
  const target = new URL(normalized);
  const configured = (env[environmentKeys[scope]] || '').split(',').map(value => value.trim()).filter(Boolean);
  if (target.protocol !== 'https:' || ![...defaultOrigins[scope], ...configured].includes(target.origin)) {
    throw new BadRequestException('此凭据的上游地址未经站点批准，请联系管理员');
  }
  return normalized;
}
