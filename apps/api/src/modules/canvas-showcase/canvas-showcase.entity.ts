import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity({ name: 'canvas_showcase' })
@Index(['type', 'status'])
export class CanvasShowcaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255, nullable: false, comment: '关联的画布ID (UUID)' })
  canvasId: string;

  @Column({ type: 'varchar', length: 50, nullable: false, default: 'hero', comment: '展位类型: hero-顶部大图, feed-置顶推荐' })
  type: string;

  @Column({ type: 'int', nullable: false, default: 0, comment: '排序权重，数值越小越靠前' })
  sortOrder: number;

  @Column({ type: 'tinyint', nullable: false, default: 1, comment: '状态: 1-启用, 0-禁用' })
  status: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
