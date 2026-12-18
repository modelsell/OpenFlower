import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity({ name: 'canvas_tags' })
@Index(['group', 'status'])
export class CanvasTagsEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true, comment: '标签名称' })
  name: string;

  @Column({ type: 'varchar', length: 50, nullable: true, default: 'general', comment: '标签分组' })
  group: string;

  @Column({ type: 'int', default: 0, comment: '热度权重' })
  weight: number;

  @Column({ type: 'tinyint', default: 1, comment: '状态: 1-启用, 0-禁用' })
  status: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
