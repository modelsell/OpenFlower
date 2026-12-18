import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

export enum SocialTaskStage {
  COPIED_CONTENT = 'COPIED_CONTENT',
  SUBMITTED_LINK = 'SUBMITTED_LINK',
  COMPLETED = 'COMPLETED',
}

export enum SocialTaskVerifyStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Entity({ name: 'social_tasks' })
@Index(['userId'])
@Index(['verifyStatus'])
export class SocialTaskEntity extends BaseEntity {
  @Column({ comment: '用户ID' })
  userId: number;

  @Column({ length: 64, unique: true, comment: '任务唯一标识' })
  taskId: string;

  @Column({
    type: 'enum',
    enum: SocialTaskStage,
    default: SocialTaskStage.COPIED_CONTENT,
    comment: '任务阶段',
  })
  stage: SocialTaskStage;

  @Column({ length: 512, nullable: true, unique: true, comment: '用户提交的链接' })
  postLink: string;

  @Column({ nullable: true, comment: '提交时间' })
  submittedAt: Date;

  @Column({
    type: 'enum',
    enum: SocialTaskVerifyStatus,
    default: SocialTaskVerifyStatus.PENDING,
    comment: '审核状态',
  })
  verifyStatus: SocialTaskVerifyStatus;
}
