import { MigrationInterface, QueryRunner } from 'typeorm';

// Only seeded display values are migrated. Custom branding, accounts and credentials stay intact.
const previousDefaults: Record<string, string> = {
  siteName: 'OpenMosaic',
  siteTitleName: 'OpenMosaic',
  registerVerifyEmailTitle: 'OpenMosaic 账号验证',
  registerVerifyEmailDesc: '欢迎使用 OpenMosaic，请在五分钟内完成账号激活。',
  registerVerifyEmailFrom: 'OpenMosaic',
  registerSuccessEmailTitle: 'OpenMosaic 账号激活成功',
  registerSuccessEmailTeamName: 'OpenMosaic',
  registerFailEmailTitle: 'OpenMosaic 账号激活失败',
  registerFailEmailTeamName: 'OpenMosaic',
};

export class RenameDefaultBrandToOpenFlower1788566400000 implements MigrationInterface {
  name = 'RenameDefaultBrandToOpenFlower1788566400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.query(
      'SELECT `id`, `configKey`, `configVal` FROM `config` WHERE `configKey` IN (?) AND `encry` = 0',
      [Object.keys(previousDefaults)],
    );
    for (const row of rows) {
      if (row.configVal !== previousDefaults[row.configKey]) continue;
      const value = row.configVal.replaceAll('OpenMosaic', 'OpenFlower');
      await queryRunner.query(
        'UPDATE `config` SET `configVal` = ? WHERE `id` = ? AND BINARY `configVal` = ?',
        [value, row.id, row.configVal],
      );
    }
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    // Retain the current brand; a rollback must not overwrite later administrator edits.
  }
}
