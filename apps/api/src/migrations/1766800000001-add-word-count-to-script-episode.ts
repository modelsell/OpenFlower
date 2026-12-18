import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddWordCountToScriptEpisode1766800000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'script_episode',
      new TableColumn({
        name: 'wordCount',
        type: 'int',
        default: 0,
        comment: '字数',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('script_episode', 'wordCount');
  }
}
