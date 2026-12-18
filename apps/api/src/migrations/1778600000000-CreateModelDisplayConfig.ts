import { MigrationInterface, QueryRunner } from 'typeorm';

type SeedRow = {
  scene: 'image' | 'video';
  model: string;
  displayName: string;
  icon: string;
  description: string;
  sort: number;
  visible?: number;
  enabled?: number;
  disabledReason?: string;
  capabilities: Record<string, any>;
};

const IMAGE_RATIOS = ['1:1', '3:2', '2:3', '3:4', '4:3', '9:16', '16:9', '21:9'];
const IMAGE_SIZES = ['1K', '2K', '4K'];

function imageCapabilities(model: string, override: Partial<Record<string, any>> = {}) {
  return {
    ratios: IMAGE_RATIOS,
    sizes: IMAGE_SIZES,
    maxRefImages: ['qwen-image', 'gpt-image-1.5', 'flux', 'flux-dev', 'flux-pro'].includes(model) ? 0 : 5,
    supportsStyleRef: ['Midjourney', 'niji'].includes(model),
    supportsCharacterRef: ['Midjourney', 'niji'].includes(model),
    supportsOmniRef: ['Midjourney', 'niji'].includes(model),
    supportsFocusEdit: true,
    supportsInpaint: true,
    hideRatio: ['flux', 'flux-dev', 'flux-pro', 'flux-kontext-max', 'flux-kontext-pro'].includes(model),
    hideSize: ['flux', 'flux-dev', 'flux-pro', 'flux-kontext-max', 'flux-kontext-pro'].includes(model),
    ...override,
  };
}

function videoCapabilities(partial: Partial<Record<string, any>> = {}) {
  return {
    ratios: ['16:9', '9:16', '1:1'],
    durations: [5, 10],
    resolutions: ['480p', '720p', '1080p'],
    supportsHeadImage: true,
    supportsTailImage: true,
    supportsRefImages: true,
    maxRefImages: 3,
    supportsRefVideo: false,
    supportsAudio: false,
    supportsGenerateAudio: false,
    ...partial,
  };
}

const imageSeedTuples: [string, string, string, string, Record<string, any>][] = [
  ['Midjourney V7', 'Midjourney', '适合宏大场景，真实感强', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/midjourney.png', imageCapabilities('Midjourney')],
  ['Niji V7', 'niji', '擅长卡通风格的模型', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/midjourney.png', imageCapabilities('niji')],
  ['即梦5.0-Seedream', 'doubao-seedream-5-0', '即梦最新旗舰图像模型，画质与语义理解全面升级。', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/jimeng-color.png', imageCapabilities('doubao-seedream-5-0', { sizes: ['2K', '3K'], supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['即梦4.5-Seedream', 'doubao-seedream-4-5-251128', '编辑更加可控，并使概念艺术和设计更具创造力。', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/jimeng-color.png', imageCapabilities('doubao-seedream-4-5-251128', { sizes: ['2K', '4K'], supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['即梦4.0-Seedream', 'seedream', '字节旗下最强图片编辑模型，支持中文', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/jimeng-color.png', imageCapabilities('seedream', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Nano Banana 2', 'nano-banana', '最新版的gemini-3.1-flash-image版本', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/google-color.png', imageCapabilities('nano-banana', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Nano Banana Pro', 'nano-banana-pro', 'Nano-banana Pro 高清/专业版', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/google-color.png', imageCapabilities('nano-banana-pro', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Qwen Image', 'qwen-image', '阿里最强大的图片编辑模型', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/qwen-color.png', imageCapabilities('qwen-image', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Qwen Image 2.0', 'qwen-image-2.0', '阿里 Qwen Image 2.0 生图模型', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/qwen-color.png', imageCapabilities('qwen-image-2.0', { ratios: ['1:1', '3:4', '4:3', '9:16', '16:9'], supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Qwen Image 2.0 Pro', 'qwen-image-2.0-pro', '阿里 Qwen Image 2.0 Pro 专业版', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/qwen-color.png', imageCapabilities('qwen-image-2.0-pro', { ratios: ['1:1', '3:4', '4:3', '9:16', '16:9'], supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['GPT Image 1.5', 'gpt-image-1.5', 'OpenAI 最先进的图象生成模型', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/openai.png', imageCapabilities('gpt-image-1.5', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['GPT Image 2.0', 'gpt-image-2', 'OpenAI 最新一代图象模型，支持参考图', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/openai.png', imageCapabilities('gpt-image-2', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Flux', 'flux', '文本生成精美图像', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/flux.png', imageCapabilities('flux', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Flux Dev', 'flux-dev', '多样化风格，支持文字生成', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/flux.png', imageCapabilities('flux-dev', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Flux Pro', 'flux-pro', '专业级人物与面孔生成', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/flux.png', imageCapabilities('flux-pro', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Flux Kontext Max', 'flux-kontext-max', '最强大的图片编辑模型', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/flux.png', imageCapabilities('flux-kontext-max', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
  ['Flux Kontext Pro', 'flux-kontext-pro', '最强大的图片编辑模型', 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/flux.png', imageCapabilities('flux-kontext-pro', { supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false })],
];

const imageSeeds: SeedRow[] = imageSeedTuples.map(([displayName, model, description, icon, capabilities], index: number) => ({
  scene: 'image' as const,
  model,
  displayName,
  icon,
  description,
  sort: index + 1,
  capabilities,
}));

const videoSeeds: SeedRow[] = [
  { model: 'seedance-2.0', displayName: 'Seedance 2.0', description: '即梦 多模态视频生成', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/jimeng-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1', '21:9'], durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], maxRefImages: 9, supportsRefVideo: true, supportsGenerateAudio: true }) },
  { model: 'seedance-2.0-fast', displayName: 'Seedance 2.0 Fast', description: '即梦 2.0 极速版', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/jimeng-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1', '21:9'], durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], maxRefImages: 9, supportsRefVideo: true, supportsGenerateAudio: true }) },
  { model: 'happyhorse', displayName: 'HappyHorse 1.0', description: '阿里 HappyHorse 1.0 文生/图生视频，720P/1080P 高质量，按秒计费', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/bailian-color.png', capabilities: videoCapabilities({ ratios: ['16:9', '9:16', '1:1', '4:3', '3:4'], durations: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], resolutions: ['720P', '1080P'], supportsTailImage: false, supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'sora2', displayName: 'Sora 2.0', description: 'OpenAI 发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/openai.png', visible: 0, enabled: 0, disabledReason: '暂未开放', capabilities: videoCapabilities({ ratios: ['16:9', '9:16'], durations: [10, 15], resolutions: [], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 1 }) },
  { model: 'veo3.1', displayName: 'Veo 3.1', description: 'Google Veo 3.1 文生视频', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/google-color.png', capabilities: videoCapabilities({ inputSchema: 'generic-video', runtimeMode: 'veoModel', ratios: ['16:9', '9:16'], durations: Array.from({ length: 27 }, (_, index) => index + 4), resolutions: ['720p', '1080p', '4k'], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 5, supportsRefVideo: true, maxRefVideos: 1 }) },
  { model: 'veo3.1-pro', displayName: 'Veo 3.1 Pro', description: 'Veo 3.1 Pro 高质量', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/google-color.png', capabilities: videoCapabilities({ inputSchema: 'generic-video', runtimeMode: 'veoModel', ratios: ['16:9', '9:16'], durations: Array.from({ length: 27 }, (_, index) => index + 4), resolutions: ['720p', '1080p', '4k'], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 5, supportsRefVideo: true, maxRefVideos: 1 }) },
  { model: 'veo3.1-components', displayName: 'Veo 3.1 Components', description: 'Veo 3.1 多图参考', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/google-color.png', capabilities: videoCapabilities({ inputSchema: 'generic-video', runtimeMode: 'veoModel', ratios: ['16:9', '9:16'], durations: Array.from({ length: 27 }, (_, index) => index + 4), resolutions: ['720p', '1080p', '4k'], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 5, supportsRefVideo: true, maxRefVideos: 1 }) },
  { model: 'minimax-hailuo-2.3', displayName: 'Hailuo 2.3', description: 'MiniMax Hailuo 2.3 视频生成', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/minimax-color.png', capabilities: videoCapabilities({ durations: [6, 10], resolutions: ['768P', '1080P'], supportsTailImage: false, supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'minimax-hailuo-2.3-fast', displayName: 'Hailuo 2.3 Fast', description: 'MiniMax Hailuo 2.3 Fast 极速版', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/minimax-color.png', capabilities: videoCapabilities({ durations: [6, 10], resolutions: ['768P', '1080P'], supportsTailImage: false, supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'minimax-s2v-01', displayName: 'Hailuo S2V-01', description: 'MiniMax S2V-01 视频生成', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/minimax-color.png', capabilities: videoCapabilities({ durations: [], resolutions: [], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 1 }) },
  { model: 'kling-video-v2-6', displayName: 'Kling 2.6', description: '打通“音”“画”两个世界：音画同出，高度协调节奏、情绪与叙事表达', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/kling-color.png', capabilities: videoCapabilities({ resolutions: [], supportsRefImages: false, maxRefImages: 0, supportsRefVideo: true }) },
  { model: 'kling-2.5', displayName: 'Kling 2.5', description: '快手发布的视频生成模型 2.5', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/kling-color.png', capabilities: videoCapabilities({ resolutions: [], supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'kling-2.1', displayName: 'Kling 2.1', description: '快手发布的视频生成模型 2.1', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/kling-color.png', capabilities: videoCapabilities({ resolutions: [], supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'kling-v1-6', displayName: 'Kling 1.6', description: '快手发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/kling-color.png', capabilities: videoCapabilities({ resolutions: [], maxRefImages: 4 }) },
  { model: 'seedance-lite', displayName: 'Seedance Lite', description: '即梦 Lite', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/jimeng-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1', '21:9'], maxRefImages: 4 }) },
  { model: 'seedance-pro', displayName: 'Seedance Pro', description: '即梦 Pro', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/jimeng-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1', '21:9'], supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'ray-2', displayName: 'Luma Ray 2', description: 'Luma 发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/luma.png', capabilities: videoCapabilities({ ratios: ['16:9'], resolutions: [], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 5 }) },
  { model: 'pika-2.0', displayName: 'Pika 2.0', description: 'Pika 发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/pika.png', capabilities: videoCapabilities({ ratios: ['16:9'], resolutions: [], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 5 }) },
  { model: 'gen3a_turbo', displayName: 'Runway Gen-3', description: 'Runway 发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/runway.png', capabilities: videoCapabilities({ ratios: ['16:9'], resolutions: [], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 5 }) },
  { model: 'viduq3-pro', displayName: 'Vidu Q3 Pro', description: '高效生成优质音视频内容，让视频内容更生动、更形象、更立体，效果更好', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/vidu-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], resolutions: ['540p', '720p', '1080p'], supportsRefImages: false, maxRefImages: 0, supportsRefVideo: true }) },
  { model: 'viduq3-turbo', displayName: 'Vidu Q3 Turbo', description: '对比viduq3-pro，生成速度更快', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/vidu-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], resolutions: ['540p', '720p', '1080p'], maxRefImages: 7, supportsRefVideo: true }) },
  { model: 'viduq2-pro', displayName: 'Vidu Q2 Pro', description: 'Vidu 2.0 高清版', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/vidu-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], resolutions: ['540p', '720p', '1080p'], supportsRefImages: false, maxRefImages: 0 }) },
  { model: 'viduq2-turbo', displayName: 'Vidu Q2 Turbo', description: 'Vidu 2.0 极速版', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/vidu-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], resolutions: ['540p', '720p', '1080p'], maxRefImages: 7 }) },
  { model: 'viduq2', displayName: 'Vidu Q2', description: '生数科技发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/vidu-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], resolutions: ['540p', '720p', '1080p'], supportsHeadImage: false, supportsTailImage: false, maxRefImages: 7 }) },
  { model: 'wan2.7', displayName: 'Wan 2.7', description: '阿里万相 2.7，支持文生/图生/参考生/视频编辑，2~15秒灵活时长', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/bailian-color.png', capabilities: videoCapabilities({ ratios: ['16:9', '9:16', '1:1', '4:3', '3:4'], durations: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], resolutions: ['720P', '1080P'], maxRefImages: 3, supportsAudio: true }) },
  { model: 'wan2.6', displayName: 'Wan 2.6', description: '阿里万相实验室发布的视频生成模型，支持文生/首尾帧生视频与参考音频/视频', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/bailian-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [5], resolutions: ['720P', '1080P'], supportsTailImage: false, maxRefImages: 1, supportsAudio: true }) },
  { model: 'wan2.5', displayName: 'Wan 2.5', description: '阿里万相实验室发布的视频生成模型', icon: 'https://registry.npmmirror.com/@lobehub/icons-static-png/1.75.0/files/dark/bailian-color.png', capabilities: videoCapabilities({ ratios: ['3:4', '4:3', '16:9', '9:16', '1:1'], durations: [5, 10], resolutions: ['480P', '720P', '1080P'], supportsRefImages: false, maxRefImages: 0 }) },
].map((row, index) => ({ scene: 'video' as const, sort: index + 1, visible: 1, enabled: 1, disabledReason: '', ...row }));

export class CreateModelDisplayConfig1778600000000 implements MigrationInterface {
  name = 'CreateModelDisplayConfig1778600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`model_display_config\` (
        \`id\` int(11) NOT NULL AUTO_INCREMENT COMMENT '主键ID',
        \`scene\` varchar(20) NOT NULL COMMENT '使用场景: image/video',
        \`model\` varchar(128) NOT NULL COMMENT '前端/调用侧模型标识',
        \`displayName\` varchar(128) NOT NULL COMMENT '展示名称',
        \`icon\` varchar(500) NULL COMMENT '图标 URL',
        \`description\` varchar(500) NULL COMMENT '展示描述',
        \`sort\` int(11) NOT NULL DEFAULT '0' COMMENT '排序，越小越靠前',
        \`visible\` tinyint(4) NOT NULL DEFAULT '1' COMMENT '是否前台展示',
        \`enabled\` tinyint(4) NOT NULL DEFAULT '1' COMMENT '是否允许新任务调用',
        \`disabledReason\` varchar(500) NULL COMMENT '禁用/下架原因',
        \`capabilities\` json NOT NULL COMMENT 'UI 能力配置',
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`idx_scene_model\` (\`scene\`, \`model\`),
        KEY \`idx_scene_visible_enabled_sort\` (\`scene\`, \`visible\`, \`enabled\`, \`sort\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='生图/生视频模型展示与能力配置';
    `);

    const seeds = [...imageSeeds, ...videoSeeds];
    for (const row of seeds) {
      await queryRunner.query(
        `
          INSERT INTO \`model_display_config\`
            (\`scene\`, \`model\`, \`displayName\`, \`icon\`, \`description\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            \`displayName\` = VALUES(\`displayName\`),
            \`icon\` = VALUES(\`icon\`),
            \`description\` = VALUES(\`description\`),
            \`sort\` = VALUES(\`sort\`),
            \`capabilities\` = VALUES(\`capabilities\`);
        `,
        [
          row.scene,
          row.model,
          row.displayName,
          row.icon,
          row.description,
          row.sort,
          row.visible ?? 1,
          row.enabled ?? 1,
          row.disabledReason || '',
          JSON.stringify(row.capabilities),
        ],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `model_display_config`');
  }
}
