import { ConnectionMetadataBuilder } from 'typeorm/connection/ConnectionMetadataBuilder';
import { fillMissingAudioCapabilities } from '../modules/audio/audioModelCatalog';
import { SeedModelsellAudioCatalog1791333000000 } from './1791333000000-SeedModelsellAudioCatalog';
import * as migrationExports from './1791333000000-SeedModelsellAudioCatalog';

describe('Modelsell audio catalog migration', () => {
  it('loads through the real TypeORM migration builder and exports only its migration class', async () => {
    expect(Object.keys(migrationExports)).toEqual(['SeedModelsellAudioCatalog1791333000000']);
    const builder = new ConnectionMetadataBuilder({ logger: { log: jest.fn() } } as any);
    const migrations = await builder.buildMigrations([require.resolve('./1791333000000-SeedModelsellAudioCatalog')]);
    expect(migrations).toHaveLength(1);
    expect(migrations[0]).toBeInstanceOf(SeedModelsellAudioCatalog1791333000000);
    expect(migrations[0].name).toBe('SeedModelsellAudioCatalog1791333000000');
  });

  it('adds missing nested fields while preserving explicit administrator values', () => {
    expect(fillMissingAudioCapabilities({ enabled: true, speed: 1, voices: ['Cherry'], nested: { a: 1, b: 2 }, optional: 'default' }, { enabled: false, speed: 0, voices: [], nested: { a: 0 }, optional: null, custom: 'kept' })).toEqual({ enabled: false, speed: 0, voices: [], nested: { a: 0, b: 2 }, optional: null, custom: 'kept' });
  });

  it('preserves existing prices, names and availability while creating exact missing model IDs', async () => {
    const current = { id: 7, mode: 'tts', model: 'mimo-v2.5-tts', displayName: 'My Voice', price: '8.5000', visible: 0, enabled: 0, capabilities: { voices: ['茉莉'], outputFormats: ['mp3'], options: { seed: { default: 23 } } } };
    const query = jest.fn(async (sql: string, params?: any[]) => {
      if (sql.startsWith('SELECT')) return [current];
      if (sql.startsWith('UPDATE')) current.capabilities = JSON.parse(params[0]);
      return [];
    });
    const migration = new SeedModelsellAudioCatalog1791333000000();
    await migration.up({ hasTable: jest.fn().mockResolvedValue(true), query } as any);
    expect(current).toMatchObject({ displayName: 'My Voice', price: '8.5000', visible: 0, enabled: 0, capabilities: { voices: ['茉莉'], outputFormats: ['mp3'], protocol: 'mimo_chat_tts' } });
    const updates = query.mock.calls.filter(([sql]) => sql.startsWith('UPDATE'));
    expect(updates).toHaveLength(1);
    expect(updates[0][0]).toBe('UPDATE `audio_model_config` SET `capabilities`=? WHERE `id`=?');
    const inserts = query.mock.calls.filter(([sql]) => sql.startsWith('INSERT'));
    expect(inserts).toHaveLength(49);
    expect(inserts.every(([sql, params]) => sql.includes('ON DUPLICATE KEY UPDATE `model`=`model`') && !params[1].startsWith('suno_') && !params[1].startsWith('`'))).toBe(true);
    const omni = inserts.find(([, params]) => params[1] === 'qwen3-omni-flash-realtime');
    expect(omni[1][7]).toBe(0);
    query.mockClear();
    await migration.down();
    expect(query).not.toHaveBeenCalled();
  });
});
