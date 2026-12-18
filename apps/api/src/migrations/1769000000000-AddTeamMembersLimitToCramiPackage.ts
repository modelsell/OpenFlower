import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddTeamMembersLimitToCramiPackage1769000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'crami_package',
      new TableColumn({
        name: 'teamMembersLimit',
        type: 'int',
        default: 1,
        isNullable: false,
        comment: '团队成员数量限制，默认1表示仅限自己',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('crami_package', 'teamMembersLimit');
  }
}
