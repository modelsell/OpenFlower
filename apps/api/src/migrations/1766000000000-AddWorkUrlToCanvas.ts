import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddWorkUrlToCanvas1766000000000 implements MigrationInterface {
  name = 'AddWorkUrlToCanvas1766000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('canvas', 'workUrl');
    if (!hasColumn) {
      await queryRunner.addColumn(
        'canvas',
        new TableColumn({
          name: 'workUrl',
          type: 'varchar',
          length: '500',
          isNullable: true,
          comment: '作品视频链接',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('canvas', 'workUrl');
    if (hasColumn) {
      await queryRunner.dropColumn('canvas', 'workUrl');
    }
  }
}
