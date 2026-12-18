import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { UserEntity } from '@/modules/user/user.entity';

@Entity({ name: 'luma_video' })
export class lumaVideoEntity extends BaseEntity {
  // 图片链接
  @Column({ type: 'text', comment: '图片链接', nullable: true })
  image_url: string;

  // 提示词
  @Column({ type: 'text', comment: '提示词', nullable: true })
  user_prompt: string;

  // 比例
  @Column({ type: 'text', comment: '比例', nullable: true })
  aspect_ratio: string;

  // 视频链接
  @Column({ type: 'text', comment: '视频链接', nullable: true })
  video_url: string;

  // 封面图链接
  @Column({ type: 'text', comment: '封面图链接', nullable: true })
  cover_url: string;

  // 状态
  @Column({
    type: 'enum',
    comment: '状态',
    enum: ['pending', 'completed', 'processing', 'failed'],
    nullable: true,
  })
  status: lumaVideo.lumaStatus;

  // video_info
  @Column({ type: 'json', comment: 'video_info', nullable: true })
  video_info: lumaVideo.lumaRsponse;

  // 失败原因
  @Column({ type: 'text', comment: '失败原因', nullable: true })
  failed_reason: string;

  // jobId;
  @Column({ type: 'text', comment: 'jobId', nullable: true })
  jobId: string;

  // userId
  @Column({ type: 'int', comment: 'userId' })
  userId: number;

  @Column({ type: 'int', nullable: true, comment: 'Modelsell凭据所有者用户ID' })
  modelsellOwnerUserId: number | null;

  @Column({ type: 'varchar', length: 128, nullable: true, comment: '画布ID' })
  canvasId: string;

  @Column({ type: 'varchar', length: 64, nullable: true, comment: '画布节点ID' })
  canvasNodeId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  // lumaVideoId
  @Column({ type: 'text', comment: 'taskId' })
  luma_video_id: string;

  // server_id
  @Column({ type: 'text', comment: 'server_id', nullable: true })
  server_id: string;

  // mode
  @Column({ type: 'text', comment: 'mode', nullable: true })
  mode: lumaVideo.lumaPlatform;

  @Column({
    type: 'varchar',
    comment: 'model',
    default: 'luma',
    length: 50,
  })
  model: string;

  // 中文提示词
  @Column({ type: 'text', comment: '中文提示词', nullable: true })
  cnPrompt: string;

  // 英文提示词
  @Column({ type: 'text', comment: '英文提示词', nullable: true })
  enPrompt: string;

  @Column({ comment: '是否删除 0: 未删除 1: 已删除', nullable: true, default: 0 })
  isDelete: number;
}
