import { MigrationInterface, QueryRunner } from 'typeorm';

const editCapabilities = {
  supportsStyleRef: false,
  supportsCharacterRef: false,
  supportsOmniRef: false,
  supportsFocusEdit: true,
  supportsInpaint: true,
  hideRatio: false,
  hideSize: false,
};

const seedreamCapabilities = {
  ...editCapabilities,
  ratios: ['1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3', '21:9'],
  sizes: ['2K', '1.5K', '1K'],
  maxRefImages: 10,
  supportsInteractiveEdit: true,
  supportsLayerDecomposition: true,
  supportsTransparentBackground: true,
  supportsWatermark: true,
  outputFormats: ['png', 'jpeg'],
};

const imageModels = [
  {
    model: 'gemini-nano-banana-2.1',
    displayName: 'Nano Banana 2.1',
    description: 'Gemini 图像生成与多图编辑，支持最高 4K 输出',
    icon: 'Google.Color',
    capabilities: {
      ...editCapabilities,
      ratios: ['1:1', '1:4', '1:8', '2:3', '3:2', '3:4', '4:1', '4:3', '4:5', '5:4', '8:1', '9:16', '16:9', '21:9'],
      sizes: ['1K', '2K', '4K'],
      maxRefImages: 14,
    },
  },
  {
    model: 'dola-seedream-5-0-flash-260915',
    displayName: 'Seedream 5.0 Flash',
    description: 'Seedream 5.0 快速图像生成与编辑，支持最高 2K 输出',
    icon: 'ByteDance.Color',
    capabilities: { ...seedreamCapabilities, promptOptimizationModes: ['standard'] },
  },
  {
    model: 'dola-seedream-5-0-pro-260628',
    displayName: 'Seedream 5.0 Pro',
    description: 'Seedream 5.0 专业图像生成与编辑，支持最高 2K 输出',
    icon: 'ByteDance.Color',
    capabilities: { ...seedreamCapabilities, promptOptimizationModes: ['standard', 'fast'] },
  },
];

export class SeedLatestImageModels1791331200000 implements MigrationInterface {
  name = 'SeedLatestImageModels1791331200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [index, row] of imageModels.entries()) {
      await queryRunner.query(
        `INSERT INTO \`model_display_config\`
          (\`scene\`, \`model\`, \`displayName\`, \`icon\`, \`description\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
         VALUES ('image', ?, ?, ?, ?, ?, 1, 1, '', ?)
         ON DUPLICATE KEY UPDATE \`model\` = \`model\``,
        [row.model, row.displayName, row.icon, row.description, index - 3, JSON.stringify(row.capabilities)],
      );
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Preserve administrator edits and the model identifiers used by saved tasks.
  }
}
