import { Entity, Column, OneToMany, ManyToOne, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { UserEntity } from '@/modules/user/user.entity';
import { RelicateEnum } from '../common/common';

@Entity({ name: 'replicate' })
export class replicateEntity extends BaseEntity {
  // 图片链接
  @Column({ type: 'text', comment: '图片链接', nullable: true })
  image_url: string;

  @Column({ type: 'text', comment: '失败原因', nullable: true })
  failed_reason: string;

  // userId
  @Column({ type: 'int', comment: '用户id' })
  userId: number;

  @Column({
    type: 'enum',
    comment: '类型',
    enum: RelicateEnum,
  })
  type: Replicate.Type;

  @Column({
    type: 'enum',
    comment: '状态',
    enum: ['starting', 'succeeded', 'failed'],
    default: 'starting',
  })
  status: 'starting' | 'succeeded' | 'failed';

  @Column({ type: 'text', comment: '任务id', nullable: true })
  jobId: string;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;
}
