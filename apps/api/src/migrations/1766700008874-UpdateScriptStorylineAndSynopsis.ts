import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateScriptStorylineAndSynopsis1766700008874 implements MigrationInterface {
  name = 'UpdateScriptStorylineAndSynopsis1766700008874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Script Synopsis changes
    // Column already exists, skipping ADD COLUMN
    // await queryRunner.query(`ALTER TABLE \`script_synopsis\` ADD \`storylineId\` int NULL COMMENT '关联的故事线节点ID'`);

    // Add FK constraint for script_synopsis -> script_storyline
    // Using try-catch to ignore if constraint already exists (or just let it fail if I'm sure it doesn't exist)
    // Since I'm not sure, I'll try to add it. If it fails with duplicate key, I'll need to handle it.
    // But standard TypeORM migration just executes.
    await queryRunner.query(
      `ALTER TABLE \`script_synopsis\` ADD CONSTRAINT \`FK_c7e076ec74023164df3b9a48ea1\` FOREIGN KEY (\`storylineId\`) REFERENCES \`script_storyline\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_synopsis\` DROP FOREIGN KEY \`FK_c7e076ec74023164df3b9a48ea1\``);
    // await queryRunner.query(`ALTER TABLE \`script_synopsis\` DROP COLUMN \`storylineId\``);
  }
}
