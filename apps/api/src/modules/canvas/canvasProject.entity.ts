import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';

@Entity({ name: 'canvas_project' })
export class CanvasProjectEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: false })
  userId: number;

  @Column({ nullable: true })
  teamId: number;

  @Column({ length: 255, nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 50, default: 'blue', nullable: true })
  theme: string;

  @Column({ length: 500, nullable: true })
  coverImage: string;

  @Column({ type: 'tinyint', default: 0 })
  isDefault: number; // 0 or 1, boolean-like

  @Column({ type: 'tinyint', default: 1, comment: '团队共享开关: 0=私有, 1=团队可见' })
  teamShareActive: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt: Date;
}
