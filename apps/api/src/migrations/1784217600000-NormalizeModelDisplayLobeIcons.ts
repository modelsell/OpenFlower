import { MigrationInterface, QueryRunner } from 'typeorm';

const iconMappings: Array<[string, string]> = [
  ['%bytedance-color.png%', 'ByteDance.Color'],
  ['%jimeng-color.png%', 'ByteDance.Color'],
  ['%gemini-color.png%', 'Gemini.Color'],
  ['%google-color.png%', 'Google.Color'],
  ['%openai.png%', 'OpenAI'],
  ['%qwen-color.png%', 'Qwen.Color'],
  ['%bailian-color.png%', 'Bailian.Color'],
  ['%flux.png%', 'Flux'],
  ['%midjourney.png%', 'Midjourney'],
];

export class NormalizeModelDisplayLobeIcons1784217600000 implements MigrationInterface {
  name = 'NormalizeModelDisplayLobeIcons1784217600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [pattern, identifier] of iconMappings) {
      await queryRunner.query(
        'UPDATE `model_display_config` SET `icon` = ? WHERE `icon` LIKE ?',
        [identifier, pattern],
      );
    }
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    // Keep identifiers because administrators may have edited them after migration.
  }
}
