import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedSeedream55ModelDisplayConfig1794700800000 implements MigrationInterface {
  name = 'SeedSeedream55ModelDisplayConfig1794700800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO \`model_display_config\`
        (\`scene\`, \`model\`, \`displayName\`, \`icon\`, \`description\`, \`sort\`, \`visible\`, \`enabled\`, \`disabledReason\`, \`capabilities\`)
       VALUES ('image', ?, 'Seedream 5.5', 'ByteDance.Color', ?, 0, 1, 1, '', ?)
       ON DUPLICATE KEY UPDATE \`model\` = \`model\`;`,
      ['dola-seedream-5-5-261028', '支持文生图、最多 10 张参考图编辑与透明 PNG，最高 2K', JSON.stringify({
        ratios: ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'],
        sizes: ['2K', '1.5K', '1K'], maxRefImages: 10,
        supportsStyleRef: false, supportsCharacterRef: false, supportsOmniRef: false,
        supportsFocusEdit: true, supportsInpaint: true, hideRatio: false, hideSize: false,
      })],
    );
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // 保留管理员可能已经编辑过的模型配置。
  }
}
