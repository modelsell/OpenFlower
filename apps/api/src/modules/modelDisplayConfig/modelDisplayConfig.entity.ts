import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export type ModelDisplayScene = 'chat' | 'image' | 'video';

@Entity({ name: 'model_display_config' })
@Index('idx_scene_model', ['scene', 'model'], { unique: true })
@Index('idx_scene_visible_enabled_sort', ['scene', 'visible', 'enabled', 'sort'])
export class ModelDisplayConfigEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 20, comment: '使用场景: chat/image/video' })
  scene: ModelDisplayScene;

  @Column({ type: 'int', nullable: true, comment: '对话模型分类 ID' })
  categoryId: number | null;

  @Column({ type: 'varchar', length: 128, comment: '前端/调用侧模型标识' })
  model: string;

  @Column({ type: 'varchar', length: 128, comment: '展示名称' })
  displayName: string;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '图片场景使用 LobeHub 图标标识，其他场景兼容 URL' })
  icon: string;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '展示描述' })
  description: string;

  @Column({ type: 'int', default: 0, comment: '排序，越小越靠前' })
  sort: number;

  @Column({ type: 'tinyint', default: 1, comment: '是否前台展示' })
  visible: number;

  @Column({ type: 'tinyint', default: 1, comment: '是否允许新任务调用' })
  enabled: number;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '禁用/下架原因' })
  disabledReason: string;

  @Column({ type: 'json', comment: 'UI 能力配置' })
  capabilities: Record<string, any>;

  @CreateDateColumn({ type: 'datetime', name: 'createdAt', comment: '创建时间' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime', name: 'updatedAt', comment: '更新时间' })
  updatedAt: Date;
}
