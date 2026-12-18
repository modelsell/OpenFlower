import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddLumaVideoCoverUrl1769000000000 implements MigrationInterface {
  name = 'AddLumaVideoCoverUrl1769000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'luma_video',
      new TableColumn({
        name: 'cover_url',
        type: 'text',
        isNullable: true,
        comment: '封面图链接',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('luma_video', 'cover_url');
  }
}
