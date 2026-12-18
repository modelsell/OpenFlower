import { MigrationInterface, QueryRunner } from 'typeorm';

const VEO_MODELS = ['veo3.1', 'veo3.1-pro', 'veo3.1-components'];
const VEO_DURATIONS = Array.from({ length: 27 }, (_, index) => index + 4);

function parseCapabilities(value: any): Record<string, any> {
  if (value && typeof value === 'object') return value;
  try {
    return JSON.parse(String(value || '{}'));
  } catch {
    return {};
  }
}

export class EnableVeoOmniVideoInputs1784390400000 implements MigrationInterface {
  name = 'EnableVeoOmniVideoInputs1784390400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.query(
      'SELECT `id`, `capabilities` FROM `model_display_config` WHERE `scene` = ? AND `model` IN (?, ?, ?)',
      ['video', ...VEO_MODELS],
    );
    for (const row of rows || []) {
      const capabilities = parseCapabilities(row.capabilities);
      await queryRunner.query('UPDATE `model_display_config` SET `capabilities` = ? WHERE `id` = ?', [
        JSON.stringify({
          ...capabilities,
          inputSchema: 'generic-video',
          runtimeMode: 'veoModel',
          durations: VEO_DURATIONS,
          supportsRefImages: true,
          maxRefImages: 5,
          supportsRefVideo: true,
          maxRefVideos: 1,
        }),
        row.id,
      ]);
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Keep the newer capability shape because administrators may edit it after migration.
  }
}
