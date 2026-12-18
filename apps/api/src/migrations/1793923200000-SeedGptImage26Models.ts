import { MigrationInterface, QueryRunner } from 'typeorm';

const capabilities = {
  ratios: [],
  sizes: ['auto', '1024x1024', '1536x1024', '1024x1536'],
  maxRefImages: 16,
  hideRatio: true,
  hideSize: false,
  supportsStyleRef: false,
  supportsCharacterRef: false,
  supportsOmniRef: false,
  supportsFocusEdit: true,
  supportsInpaint: true,
  supportsTransparentBackground: true,
  supportsCustomSize: true,
  supportsOutputCompression: true,
  supportsAnimation: true,
  supportsSvg: true,
  supportsMarkup: true,
  supportsMask: true,
  supportsStreaming: true,
  outputFormats: ['png', 'jpeg', 'webp', 'gif', 'svg'],
  qualities: ['auto', 'low', 'medium', 'high', 'xhigh', 'max'],
  complexities: ['low', 'medium', 'high'],
  backgrounds: ['auto', 'opaque', 'transparent'],
  moderationLevels: ['auto', 'low'],
  maxOutputImages: 10,
  maxPartialImages: 3,
};

const models = [
  {
    model: 'gpt-image-2.6-sunburst',
    displayName: 'GPT Image 2.6 Sunburst',
    description: '复杂构图与精细图片编辑，支持 GIF 动画和 SVG 矢量输出',
  },
  {
    model: 'gpt-image-2.6-flare',
    displayName: 'GPT Image 2.6 Flare',
    description: '快速图片生成与反复编辑，支持 GIF 动画和 SVG 矢量输出',
  },
];

export class SeedGptImage26Models1793923200000 implements MigrationInterface {
  name = 'SeedGptImage26Models1793923200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [index, row] of models.entries()) {
      await queryRunner.query(
        `INSERT INTO \`model_display_config\`
          (\`scene\`, \`model\`, \`displayName\`, \`icon\`, \`description\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
         VALUES ('image', ?, ?, 'OpenAI', ?, ?, 1, 1, '', ?)
         ON DUPLICATE KEY UPDATE \`model\` = \`model\``,
        [row.model, row.displayName, row.description, index - 5, JSON.stringify(capabilities)],
      );
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Retain administrator choices and model identifiers referenced by saved tasks.
  }
}
