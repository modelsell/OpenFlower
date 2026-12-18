import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, Index } from 'typeorm';

@Entity({ name: 'canvas_comment_thread' })
@Index(['canvasId'])
export class CanvasCommentThreadEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 64, nullable: false })
  canvasId: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  nodeId: string;

  @Column({ type: 'int', nullable: false })
  x: number;

  @Column({ type: 'int', nullable: false })
  y: number;

  @Column({ type: 'int', nullable: true })
  createdBy: number;

  @Column({ type: 'tinyint', default: 0, nullable: true })
  resolved: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;
}
