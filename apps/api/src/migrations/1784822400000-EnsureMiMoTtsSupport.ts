import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

const capabilities = JSON.stringify({
  languages: ['auto', 'zh', 'en'],
  voices: ['mimo_default', '冰糖', '茉莉', '苏打', '白桦', 'Mia', 'Chloe', 'Milo', 'Dean'],
  maxDuration: 600,
  outputFormats: ['wav', 'mp3'],
  supportsLyrics: false,
  supportsInstrumental: false,
  supportsReferenceAudio: false,
  supportsAsync: false,
});

export class EnsureMiMoTtsSupport1784822400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('audio_model_config')) {
      await queryRunner.query(
        `INSERT INTO \`audio_model_config\` (\`mode\`, \`model\`, \`displayName\`, \`provider\`, \`description\`, \`price\`, \`sort\`, \`visible\`, \`enabled\`, \`capabilities\`) VALUES (?, ?, ?, ?, ?, 0, 0, 1, 1, ?) ON DUPLICATE KEY UPDATE \`displayName\`=VALUES(\`displayName\`), \`provider\`=VALUES(\`provider\`), \`description\`=VALUES(\`description\`), \`capabilities\`=VALUES(\`capabilities\`)`,
        ['tts', 'mimo-v2.5-tts', 'MiMo V2.5 TTS', 'Xiaomi MiMo', '小米 MiMo V2.5 预置音色语音合成模型。', capabilities],
      );
      await queryRunner.query(
        `UPDATE \`audio_model_config\` SET \`visible\`=0, \`enabled\`=0, \`disabledReason\`='占位模型未接入生成通道，请使用 mimo-v2.5-tts' WHERE \`mode\`='tts' AND \`model\`='qwen3-tts'`,
      );
    }
    if (!(await queryRunner.hasTable('audio_generation'))) {
      await queryRunner.createTable(new Table({
        name: 'audio_generation',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'userId', type: 'int' }, { name: 'mode', type: 'varchar', length: '24' },
          { name: 'model', type: 'varchar', length: '128' }, { name: 'text', type: 'longtext' },
          { name: 'voice', type: 'varchar', length: '128', isNullable: true },
          { name: 'format', type: 'varchar', length: '16', default: "'wav'" },
          { name: 'audioUrl', type: 'varchar', length: '1000', isNullable: true },
          { name: 'upstreamId', type: 'varchar', length: '128', isNullable: true },
          { name: 'status', type: 'int', default: 1 },
          { name: 'errorMessage', type: 'varchar', length: '1000', isNullable: true },
          { name: 'usage', type: 'json', isNullable: true },
          { name: 'createdAt', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)' },
          { name: 'updatedAt', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)', onUpdate: 'CURRENT_TIMESTAMP(6)' },
        ],
      }), true);
      await queryRunner.createIndex('audio_generation', new TableIndex({ name: 'idx_audio_generation_user_created', columnNames: ['userId', 'createdAt'] }));
    }
  }

  async down(): Promise<void> {}
}
