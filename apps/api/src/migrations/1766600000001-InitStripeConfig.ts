import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitStripeConfig1766600000001 implements MigrationInterface {
  name = 'InitStripeConfig1766600000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Insert Stripe configuration keys if they don't exist
    const stripeConfigs = [
      { key: 'payStripeStatus', val: '0', public: 1, encry: 0, status: 1 },
      { key: 'payStripeSecretKey', val: '', public: 0, encry: 1, status: 1 },
      { key: 'payStripePublishableKey', val: '', public: 0, encry: 0, status: 1 },
      { key: 'payStripeWebhookSecret', val: '', public: 0, encry: 1, status: 1 },
    ];

    for (const config of stripeConfigs) {
      await queryRunner.query(
        `INSERT INTO \`config\` (\`configKey\`, \`configVal\`, \`public\`, \`encry\`, \`status\`)
                 SELECT '${config.key}', '${config.val}', ${config.public}, ${config.encry}, ${config.status}
                 WHERE NOT EXISTS (SELECT 1 FROM \`config\` WHERE \`configKey\` = '${config.key}')`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM \`config\` WHERE \`configKey\` IN ('payStripeStatus', 'payStripeSecretKey', 'payStripePublishableKey', 'payStripeWebhookSecret')`,
    );
  }
}
