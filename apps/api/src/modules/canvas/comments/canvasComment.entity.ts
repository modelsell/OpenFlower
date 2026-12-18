import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, Index } from 'typeorm';

@Entity({ name: 'canvas_comment' })
@Index(['threadId'])
export class CanvasCommentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: false })
  threadId: number;

  @Column({ type: 'int', nullable: false })
  authorId: number;

  @Column({ type: 'longtext', nullable: false })
  content: string;

  @Column({ type: 'json', nullable: true })
  mentions: any;

  @Column({ type: 'int', nullable: true })
  replyToCommentId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;
}
