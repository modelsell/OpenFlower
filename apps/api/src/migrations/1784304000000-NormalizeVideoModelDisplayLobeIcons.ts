import { MigrationInterface, QueryRunner } from 'typeorm';

const iconMappings: Array<[string, string]> = [
  ['%bytedance-color.png%', 'ByteDance.Color'],
  ['%jimeng-color.png%', 'ByteDance.Color'],
  ['%bailian-color.png%', 'Bailian.Color'],
  ['%openai.png%', 'OpenAI'],
  ['%google-color.png%', 'Google.Color'],
  ['%minimax-color.png%', 'Minimax.Color'],
  ['%kling-color.png%', 'Kling.Color'],
  ['%luma.png%', 'Luma'],
  ['%pika.png%', 'Pika'],
  ['%runway.png%', 'Runway'],
  ['%vidu-color.png%', 'Vidu.Color'],
];

export class NormalizeVideoModelDisplayLobeIcons1784304000000 implements MigrationInterface {
  name = 'NormalizeVideoModelDisplayLobeIcons1784304000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [pattern, identifier] of iconMappings) {
      await queryRunner.query(
        'UPDATE `model_display_config` SET `icon` = ? WHERE `scene` = ? AND `icon` LIKE ?',
        [identifier, 'video', pattern],
      );
    }
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    // Keep identifiers because administrators may have edited them after migration.
  }
}
