import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateAudioVoice1791331400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('audio_voice')) return;
    await queryRunner.createTable(new Table({ name: 'audio_voice', columns: [
      { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
      { name: 'userId', type: 'int' }, { name: 'credentialScope', type: 'varchar', length: '128' },
      { name: 'mode', type: 'varchar', length: '24' }, { name: 'name', type: 'varchar', length: '256' },
      { name: 'serviceModel', type: 'varchar', length: '128' }, { name: 'targetModel', type: 'varchar', length: '128' },
      { name: 'provider', type: 'varchar', length: '128', isNullable: true },
      { name: 'upstreamVoiceId', type: 'varchar', length: '256', isNullable: true },
      { name: 'sampleUrl', type: 'varchar', length: '1000', isNullable: true },
      { name: 'referenceAudioUrl', type: 'varchar', length: '1000', isNullable: true },
      { name: 'description', type: 'longtext', isNullable: true },
      { name: 'language', type: 'varchar', length: '64', isNullable: true }, { name: 'metadata', type: 'json', isNullable: true },
      { name: 'createdAt', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)' },
      { name: 'updatedAt', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)', onUpdate: 'CURRENT_TIMESTAMP(6)' },
    ] }), true);
    await queryRunner.createIndex('audio_voice', new TableIndex({ name: 'idx_audio_voice_owner_scope', columnNames: ['userId', 'credentialScope'] }));
    await queryRunner.createIndex('audio_voice', new TableIndex({ name: 'idx_audio_voice_owner_scope_upstream', columnNames: ['userId', 'credentialScope', 'upstreamVoiceId'], isUnique: true }));
  }
  async down(): Promise<void> { /* Retain user-created voices and presets. */ }
}
