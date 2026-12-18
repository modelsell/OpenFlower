import { MigrationInterface, QueryRunner } from 'typeorm';
import { AUDIO_MODEL_CATALOG, fillMissingAudioCapabilities } from '../modules/audio/audioModelCatalog';

export class SeedModelsellAudioCatalog1791333000000 implements MigrationInterface {
  name = 'SeedModelsellAudioCatalog1791333000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('audio_model_config'))) return;
    const existingRows = await queryRunner.query('SELECT `id`, `mode`, `model`, `capabilities` FROM `audio_model_config`');
    const byIdentity = new Map((existingRows || []).map(row => [`${row.mode}:${row.model}`, row]));
    for (const [index, row] of AUDIO_MODEL_CATALOG.entries()) {
      const current: any = byIdentity.get(`${row.mode}:${row.model}`);
      if (current) {
        let capabilities = current.capabilities;
        if (typeof capabilities === 'string') capabilities = JSON.parse(capabilities);
        const next = fillMissingAudioCapabilities(row.capabilities, capabilities);
        if (JSON.stringify(next) !== JSON.stringify(capabilities)) {
          await queryRunner.query('UPDATE `audio_model_config` SET `capabilities`=? WHERE `id`=?', [JSON.stringify(next), current.id]);
        }
      } else {
        await queryRunner.query(
          `INSERT INTO \`audio_model_config\`
            (\`mode\`, \`model\`, \`displayName\`, \`provider\`, \`icon\`, \`description\`, \`price\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?, 1, ?, ?, ?)
           ON DUPLICATE KEY UPDATE \`model\`=\`model\``,
          [row.mode, row.model, row.displayName, row.provider, row.icon, row.description, index, row.enabled ? 1 : 0, row.disabledReason, JSON.stringify(row.capabilities)],
        );
      }
    }
  }

  async down(): Promise<void> {
    // Keep model identities, user histories, and all administrator edits during rollback.
  }
}
