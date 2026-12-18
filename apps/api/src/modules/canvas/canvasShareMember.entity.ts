import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity({ name: 'canvas_share_member' })
export class CanvasShareMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'varchar', length: 64, nullable: false })
  canvasId: string;

  @Index()
  @Column({ nullable: false })
  userId: number;

  @Column({ type: 'tinyint', default: 1 })
  active: number;

  @CreateDateColumn()
  createdAt: Date;
}
