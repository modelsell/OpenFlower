import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateAudioModelConfig1784736000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const exists = await queryRunner.hasTable('audio_model_config');
    if (exists) return;
    await queryRunner.createTable(new Table({
      name: 'audio_model_config',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'mode', type: 'varchar', length: '24', comment: 'tts/asr/voice_clone/voice_design' },
        { name: 'model', type: 'varchar', length: '128' },
        { name: 'displayName', type: 'varchar', length: '128' },
        { name: 'provider', type: 'varchar', length: '128', default: "''" },
        { name: 'icon', type: 'varchar', length: '500', isNullable: true },
        { name: 'description', type: 'varchar', length: '500', isNullable: true },
        { name: 'price', type: 'decimal', precision: 12, scale: 4, default: 0 },
        { name: 'sort', type: 'int', default: 0 },
        { name: 'visible', type: 'tinyint', default: 1 },
        { name: 'enabled', type: 'tinyint', default: 1 },
        { name: 'disabledReason', type: 'varchar', length: '500', isNullable: true },
        { name: 'capabilities', type: 'json' },
        { name: 'createdAt', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)' },
        { name: 'updatedAt', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)', onUpdate: 'CURRENT_TIMESTAMP(6)' },
      ],
    }), true);
    await queryRunner.createIndex('audio_model_config', new TableIndex({ name: 'idx_audio_mode_model', columnNames: ['mode', 'model'], isUnique: true }));
    await queryRunner.createIndex('audio_model_config', new TableIndex({ name: 'idx_audio_mode_visible_enabled_sort', columnNames: ['mode', 'visible', 'enabled', 'sort'] }));
    await queryRunner.query(`INSERT INTO \`audio_model_config\` (\`mode\`, \`model\`, \`displayName\`, \`provider\`, \`description\`, \`price\`, \`capabilities\`) VALUES ('tts', 'mimo-v2.5-tts', 'MiMo V2.5 TTS', 'Xiaomi MiMo', '小米 MiMo V2.5 预置音色语音合成模型。', 0, '{"languages":["auto","zh","en"],"voices":["mimo_default","冰糖","茉莉","苏打","白桦","Mia","Chloe","Milo","Dean"],"maxDuration":600,"outputFormats":["wav","mp3"],"supportsLyrics":false,"supportsInstrumental":false,"supportsReferenceAudio":false,"supportsAsync":false}')`);
    await queryRunner.query(`CREATE TABLE \`audio_generation\` (\`id\` int NOT NULL AUTO_INCREMENT, \`userId\` int NOT NULL, \`mode\` varchar(24) NOT NULL, \`model\` varchar(128) NOT NULL, \`text\` longtext NOT NULL, \`voice\` varchar(128) NULL, \`format\` varchar(16) NOT NULL DEFAULT 'wav', \`audioUrl\` varchar(1000) NULL, \`upstreamId\` varchar(128) NULL, \`status\` int NOT NULL DEFAULT 1, \`errorMessage\` varchar(1000) NULL, \`usage\` json NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`idx_audio_generation_user_created\` (\`userId\`, \`createdAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('audio_generation')) await queryRunner.dropTable('audio_generation');
    if (await queryRunner.hasTable('audio_model_config')) await queryRunner.dropTable('audio_model_config');
  }
}
