import { MigrationInterface, QueryRunner } from 'typeorm';

const capabilities = JSON.stringify({
  languages: ['auto', 'zh', 'en'],
  voices: [],
  maxDuration: 0,
  inputFormats: ['mp3', 'wav'],
  outputFormats: [],
  supportsReferenceAudio: true,
  supportsAsync: false,
});

export class AddMiMoAsrSupport1784908800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('audio_model_config'))) return;
    await queryRunner.query(
      `INSERT INTO \`audio_model_config\` (\`mode\`, \`model\`, \`displayName\`, \`provider\`, \`description\`, \`price\`, \`sort\`, \`visible\`, \`enabled\`, \`capabilities\`) VALUES (?, ?, ?, ?, ?, 0, 0, 1, 1, ?) ON DUPLICATE KEY UPDATE \`displayName\`=VALUES(\`displayName\`), \`provider\`=VALUES(\`provider\`), \`description\`=VALUES(\`description\`), \`capabilities\`=VALUES(\`capabilities\`)`,
      ['asr', 'mimo-v2.5-asr', 'MiMo V2.5 ASR', 'Xiaomi MiMo', '小米 MiMo V2.5 中英文语音识别模型。', capabilities],
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('audio_model_config')) {
      await queryRunner.query(`DELETE FROM \`audio_model_config\` WHERE \`mode\`='asr' AND \`model\`='mimo-v2.5-asr'`);
    }
  }
}
