import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserFieldsToActivationCode1774000000000 implements MigrationInterface {
  name = 'AddUserFieldsToActivationCode1774000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 添加创建者用户ID字段
    await queryRunner.query(`
            ALTER TABLE \`activation_code\`
            ADD COLUMN \`creatorUserId\` int NULL COMMENT '创建者用户ID，null表示admin创建'
        `);

    // 添加索引
    await queryRunner.query(`
            CREATE INDEX \`IDX_activation_code_creator\` ON \`activation_code\` (\`creatorUserId\`)
        `);

    // 添加使用者用户ID字段
    await queryRunner.query(`
            ALTER TABLE \`activation_code\`
            ADD COLUMN \`usedByUserId\` int NULL COMMENT '使用者用户ID'
        `);

    // 添加使用者用户名字段
    await queryRunner.query(`
            ALTER TABLE \`activation_code\`
            ADD COLUMN \`usedByUsername\` varchar(64) NULL COMMENT '使用者用户名'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX \`IDX_activation_code_creator\` ON \`activation_code\``);
    await queryRunner.query(`ALTER TABLE \`activation_code\` DROP COLUMN \`usedByUsername\``);
    await queryRunner.query(`ALTER TABLE \`activation_code\` DROP COLUMN \`usedByUserId\``);
    await queryRunner.query(`ALTER TABLE \`activation_code\` DROP COLUMN \`creatorUserId\``);
  }
}
