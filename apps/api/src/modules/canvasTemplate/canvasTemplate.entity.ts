import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';

@Entity({ name: 'canvas_template' })
export class CanvasTemplateEntity extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64, nullable: true, comment: '业务唯一标识(跨服务器导入导出用)' })
  templateUid: string;

  @Column({ type: 'varchar', length: 128, comment: '模板名称' })
  title: string;

  @Column({ type: 'text', nullable: true, comment: '模板简介(一句话)' })
  description: string;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '封面图 URL(运营独立上传)' })
  coverUrl: string;

  @Column({ type: 'longtext', nullable: true, comment: '画布序列化内容(Y.Doc JSON)' })
  content: string;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '画布快照 URL(可选)' })
  snapshotUrl: string;

  @Column({ type: 'varchar', length: 50, nullable: true, comment: '分类(text/image/video/music/workflow,单选)' })
  category: string;

  @Column({ type: 'simple-array', nullable: true, comment: '标签' })
  tags: string[];

  @Column({ type: 'int', default: 100, comment: '排序权重,大者靠前' })
  order: number;

  @Column({ type: 'tinyint', default: 1, comment: '上下架状态: 0 下架 1 上架' })
  status: number;

  @Column({ type: 'int', default: 0, comment: '使用次数' })
  useCount: number;

  @Column({ type: 'varchar', length: 64, nullable: true, comment: '内容来源画布 ID,便于运营回溯' })
  sourceCanvasId: string;
}
