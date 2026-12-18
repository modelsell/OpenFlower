import { MigrationInterface, QueryRunner } from 'typeorm';

const requestedTypes = {
  prompt: 'mediumtext',
  fullPrompt: 'mediumtext',
  chinese_prompt: 'mediumtext',
  image: 'longtext',
  extend: 'longtext',
} as const;

const textCapacity = { tinytext: 0, text: 1, mediumtext: 2, longtext: 3 };

export class ExpandImageRequestStorage1793923300000 implements MigrationInterface {
  name = 'ExpandImageRequestStorage1793923300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Reuse each real column definition to retain collation, nullability, defaults and comments.
    // Explicit MODIFY avoids any ORM type-change implementation that drops and re-adds columns.
    const rows = await queryRunner.query('SHOW CREATE TABLE `midjourney`');
    const createTable = rows?.[0]?.['Create Table'];
    if (typeof createTable !== 'string') throw new Error('Cannot inspect midjourney column definitions');

    const modifications: string[] = [];
    for (const [name, targetType] of Object.entries(requestedTypes)) {
      const definition = new RegExp('^\\s*`' + name + '`\\s+(tinytext|text|mediumtext|longtext)\\b([^\\r\\n]*)', 'im').exec(createTable);
      if (!definition) throw new Error(`Cannot inspect midjourney.${name} text column`);
      const currentType = definition[1].toLowerCase() as keyof typeof textCapacity;
      if (textCapacity[currentType] >= textCapacity[targetType]) continue;
      const attributes = definition[2].replace(/,\s*$/, '');
      modifications.push(`MODIFY COLUMN \`${name}\` ${targetType}${attributes}`);
    }
    if (modifications.length) {
      await queryRunner.query(`ALTER TABLE \`midjourney\` ${modifications.join(', ')}`);
    }
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Do not truncate saved prompts or image references when application code is rolled back.
  }
}
