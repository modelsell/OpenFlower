import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from 'typeorm';

export class AddCanvasTagsSystem1766500000000 implements MigrationInterface {
  name = 'AddCanvasTagsSystem1766500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. 为 canvas 表添加 category 字段（一级分类）
    await queryRunner.addColumn(
      'canvas',
      new TableColumn({
        name: 'category',
        type: 'varchar',
        length: '50',
        isNullable: true,
        comment: '一级分类: video, image, text, music, workflow',
      }),
    );

    // 2. 为 category 添加索引
    await queryRunner.createIndex(
      'canvas',
      new TableIndex({
        name: 'IDX_canvas_category',
        columnNames: ['category'],
      }),
    );

    // 3. 创建 canvas_tags 标签池表
    await queryRunner.createTable(
      new Table({
        name: 'canvas_tags',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '50',
            isNullable: false,
            comment: '标签名称',
          },
          {
            name: 'group',
            type: 'varchar',
            length: '50',
            isNullable: true,
            default: "'general'",
            comment: '标签分组: general, style, model, function',
          },
          {
            name: 'weight',
            type: 'int',
            default: 0,
            comment: '热度权重，数值越大越热门',
          },
          {
            name: 'status',
            type: 'tinyint',
            default: 1,
            comment: '状态: 1-启用, 0-禁用',
          },
          {
            name: 'createdAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
        indices: [
          {
            name: 'IDX_canvas_tags_name',
            columnNames: ['name'],
            isUnique: true,
          },
          {
            name: 'IDX_canvas_tags_group',
            columnNames: ['group'],
          },
        ],
      }),
      true,
    );

    // 4. 插入预设标签
    await queryRunner.query(`
      INSERT INTO canvas_tags (name, \`group\`, weight, status) VALUES
      ('AI绘画', 'function', 100, 1),
      ('视频生成', 'function', 90, 1),
      ('文本创作', 'function', 85, 1),
      ('音乐生成', 'function', 80, 1),
      ('智能体', 'function', 75, 1),
      ('工作流', 'function', 70, 1),
      ('二次元', 'style', 60, 1),
      ('写实', 'style', 55, 1),
      ('插画', 'style', 50, 1),
      ('3D', 'style', 45, 1),
      ('Flux', 'model', 40, 1),
      ('MidJourney', 'model', 38, 1),
      ('Sora', 'model', 35, 1),
      ('GPT', 'model', 30, 1),
      ('效率工具', 'general', 25, 1),
      ('创意设计', 'general', 20, 1),
      ('内容营销', 'general', 15, 1),
      ('教育学习', 'general', 10, 1)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('canvas_tags');
    await queryRunner.dropIndex('canvas', 'IDX_canvas_category');
    await queryRunner.dropColumn('canvas', 'category');
  }
}
