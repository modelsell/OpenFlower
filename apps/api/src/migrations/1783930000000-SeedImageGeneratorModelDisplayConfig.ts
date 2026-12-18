import { MigrationInterface, QueryRunner } from 'typeorm';

type ImageModelSeed = {
  model: string;
  displayName: string;
  description: string;
  icon: string;
};

const providerIcons = {
  alibaba: 'Qwen.Color',
  bytedance: 'ByteDance.Color',
  flux: 'Flux',
  google: 'Google.Color',
  midjourney: 'Midjourney',
  openai: 'OpenAI',
};

const imageModels: ImageModelSeed[] = [
  { model: 'seedream-5-pro', displayName: 'Seedream 5 Pro', description: '旗舰级高质量生成与编辑', icon: providerIcons.bytedance },
  { model: 'nano-banana-2', displayName: 'Nano Banana 2', description: '快速、高质量生成与多图编辑', icon: providerIcons.google },
  { model: 'nano-banana-pro', displayName: 'Nano Banana Pro', description: '更强细节与专业级画质', icon: providerIcons.google },
  { model: 'gpt-image-2', displayName: 'GPT Image 2', description: '自然语言驱动的高质量生成与编辑', icon: providerIcons.openai },
  { model: 'nano-banana-2-lite', displayName: 'Nano Banana 2 Lite', description: '高性价比快速批量创作', icon: providerIcons.google },
  { model: 'nano-banana', displayName: 'Nano Banana', description: '原版照片级生成与编辑模型', icon: providerIcons.google },
  { model: 'seedream-5-lite', displayName: 'Seedream 5 Lite', description: '轻量快速的创意迭代模型', icon: providerIcons.bytedance },
  { model: 'seedream-4.5', displayName: 'Seedream 4.5', description: '通用构图与中文提示词能力', icon: providerIcons.bytedance },
  { model: 'gpt-image-1.5', displayName: 'GPT Image 1.5', description: '快速生成、质量预设与输入还原', icon: providerIcons.openai },
  { model: 'qwen-image-2.0', displayName: 'Qwen Image 2.0', description: 'Standard/Pro 两档，最高 2K', icon: providerIcons.alibaba },
  { model: 'qwen-image', displayName: 'Qwen Image', description: '擅长文生图和图片编辑', icon: providerIcons.alibaba },
  { model: 'wan-2.7', displayName: 'WAN 2.7', description: 'Standard/Pro 与思考模式，最高 4K', icon: providerIcons.alibaba },
  { model: 'wan-2.6', displayName: 'WAN 2.6', description: '文生图和多图编辑', icon: providerIcons.alibaba },
  { model: 'wan-2.5', displayName: 'WAN 2.5', description: '自定义尺寸、种子与负面提示词', icon: providerIcons.alibaba },
  { model: 'flux-2-klein', displayName: 'FLUX 2 Klein', description: '紧凑而强大的生成与编辑模型', icon: providerIcons.flux },
  { model: 'z-image-turbo', displayName: 'Z-Image Turbo', description: '针对速度优化的超快生成', icon: providerIcons.alibaba },
  { model: 'midjourney', displayName: 'Midjourney', description: '真实感、构图和风格化创作', icon: providerIcons.midjourney },
  { model: 'niji', displayName: 'Niji', description: '动漫、插画与角色设计', icon: providerIcons.midjourney },
];

export class SeedImageGeneratorModelDisplayConfig1783930000000 implements MigrationInterface {
  name = 'SeedImageGeneratorModelDisplayConfig1783930000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [index, row] of imageModels.entries()) {
      await queryRunner.query(
        `
          INSERT INTO \`model_display_config\`
            (\`scene\`, \`model\`, \`displayName\`, \`icon\`, \`description\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
          VALUES (?, ?, ?, ?, ?, ?, 1, 1, '', ?)
          ON DUPLICATE KEY UPDATE \`model\` = \`model\`;
        `,
        ['image', row.model, row.displayName, row.icon, row.description, index + 1, JSON.stringify({})],
      );
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Preserve rows because administrators may have edited them after seeding.
  }
}
