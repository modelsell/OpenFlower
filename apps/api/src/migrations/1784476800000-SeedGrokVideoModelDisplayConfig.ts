import { MigrationInterface, QueryRunner } from 'typeorm';

const GROK_MODELS = [
  {
    model: 'grok-imagine-video',
    displayName: 'Grok Imagine Video',
    description: 'Grok 文生视频与单图、单视频参考生成',
  },
  {
    model: 'grok-imagine-video-1.5-preview',
    displayName: 'Grok Imagine Video 1.5 Preview',
    description: 'Grok Imagine Video 1.5 预览版',
  },
];

const capabilities = {
  inputSchema: 'generic-video',
  runtimeMode: 'grokModel',
  ratios: ['16:9', '9:16', '1:1', '2:3', '3:2'],
  durations: [6, 10],
  resolutions: ['480p', '720p'],
  supportsHeadImage: false,
  supportsTailImage: false,
  supportsRefImages: true,
  maxRefImages: 1,
  supportsRefVideo: true,
  maxRefVideos: 1,
  supportsAudio: false,
  maxRefAudios: 0,
  supportsGenerateAudio: false,
  supportsWatermark: false,
};

export class SeedGrokVideoModelDisplayConfig1784476800000 implements MigrationInterface {
  name = 'SeedGrokVideoModelDisplayConfig1784476800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [index, row] of GROK_MODELS.entries()) {
      await queryRunner.query(
        `
          INSERT INTO \`model_display_config\`
            (\`scene\`, \`model\`, \`displayName\`, \`icon\`, \`description\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
          VALUES ('video', ?, ?, 'XAI.Color', ?, ?, 1, 1, '', ?)
          ON DUPLICATE KEY UPDATE
            \`displayName\` = VALUES(\`displayName\`),
            \`icon\` = VALUES(\`icon\`),
            \`description\` = VALUES(\`description\`),
            \`capabilities\` = VALUES(\`capabilities\`);
        `,
        [row.model, row.displayName, row.description, index + 1, JSON.stringify({ ...capabilities, runtimeModel: row.model })],
      );
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Preserve rows because administrators may have edited them after seeding.
  }
}
