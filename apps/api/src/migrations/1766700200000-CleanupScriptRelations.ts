import { MigrationInterface, QueryRunner } from 'typeorm';

export class CleanupScriptRelations1766700200000 implements MigrationInterface {
  name = 'CleanupScriptRelations1766700200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop synopsisId from script_storyline if it exists
    try {
      await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP COLUMN \`synopsisId\``);
    } catch (e) {
      console.log('synopsisId column might not exist, skipping drop');
    }

    // Sync FKs and Indexes for script_storyline and script_worldview (from CheckSync)
    // These changes align the DB constraints with the Entity definitions

    // script_storyline scriptId
    try {
      await queryRunner.query(`DROP INDEX \`FK_script_storyline_scriptId\` ON \`script_storyline\``);
    } catch (e) {}
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` ADD CONSTRAINT \`FK_98cd63a75500df566a85b0a9bc0\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    // script_storyline parentId
    try {
      await queryRunner.query(`DROP INDEX \`FK_script_storyline_parentId\` ON \`script_storyline\``);
    } catch (e) {}
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` ADD CONSTRAINT \`FK_709f45daf7dd513344f0f0654a8\` FOREIGN KEY (\`parentId\`) REFERENCES \`script_storyline\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    // script_worldview scriptId
    try {
      await queryRunner.query(`DROP INDEX \`FK_script_worldview_scriptId\` ON \`script_worldview\``);
    } catch (e) {}
    await queryRunner.query(
      `ALTER TABLE \`script_worldview\` ADD CONSTRAINT \`FK_8255a97665261f05960c76ac35e\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert FK changes
    await queryRunner.query(`ALTER TABLE \`script_worldview\` DROP FOREIGN KEY \`FK_8255a97665261f05960c76ac35e\``);
    await queryRunner.query(`CREATE INDEX \`FK_script_worldview_scriptId\` ON \`script_worldview\` (\`scriptId\`)`);

    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP FOREIGN KEY \`FK_709f45daf7dd513344f0f0654a8\``);
    await queryRunner.query(`CREATE INDEX \`FK_script_storyline_parentId\` ON \`script_storyline\` (\`parentId\`)`);

    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP FOREIGN KEY \`FK_98cd63a75500df566a85b0a9bc0\``);
    await queryRunner.query(`CREATE INDEX \`FK_script_storyline_scriptId\` ON \`script_storyline\` (\`scriptId\`)`);

    // Add back synopsisId
    await queryRunner.query(`ALTER TABLE \`script_storyline\` ADD \`synopsisId\` int NULL COMMENT '关联的梗概ID'`);
  }
}
