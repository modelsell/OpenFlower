import { BaseEntity } from '@/common/entity/baseEntity';
import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'pic_wish' })
export class PicWish extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  type: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  originalImageUrl: string;

  @Column({ nullable: true })
  userId: number;

  @Column({
    nullable: true,
    type: 'varchar',
    length: 1024, // 增加长度，原来可能是255
    name: 'modifyImageUrl',
  })
  modifyImageUrl: string;

  @Column({ nullable: true })
  taskId: string;

  @Column({ default: 0 })
  status: number;

  @Column({ type: 'text', nullable: true })
  responseJson: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;
}
