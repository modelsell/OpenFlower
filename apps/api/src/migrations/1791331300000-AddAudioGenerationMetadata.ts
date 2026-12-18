import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddAudioGenerationMetadata1791331300000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('audio_generation'))) return;
    for (const name of ['requestMetadata', 'resultMetadata']) {
      if (!(await queryRunner.hasColumn('audio_generation', name))) await queryRunner.addColumn('audio_generation', new TableColumn({ name, type: 'json', isNullable: true }));
    }
    const table = await queryRunner.getTable('audio_generation');
    const voice = table?.findColumnByName('voice');
    if (voice && Number(voice.length) < 256) await queryRunner.changeColumn('audio_generation', voice, new TableColumn({ ...voice, length: '256' }));
  }
  async down(): Promise<void> { /* Keep historical metadata when rolling back application code. */ }
}
