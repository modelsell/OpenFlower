import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';
import { MjBatchTaskEntity } from './mj-batch-task.entity';

@Entity({ name: 'mj_batch_sub_task' })
export class MjBatchSubTaskEntity extends BaseEntity {
  @Column({ comment: '批次任务ID' })
  batchTaskId: number;

  @Column({ comment: '完整提示词', type: 'text' })
  fullPrompt: string;

  @Column({ comment: '任务状态: 1待执行 2执行中 3已完成 4已取消 5执行失败 6绘图完成待处理', default: 1 })
  status: number;

  @Column({ comment: 'MJ任务ID', nullable: true })
  mjTaskId: string;

  @Column({ comment: '图片URL', nullable: true, type: 'text' })
  imageUrl: string;

  @Column({ comment: 'OSS存储地址', nullable: true, type: 'text' })
  ossUrl: string;

  @Column({ comment: '失败原因', nullable: true, type: 'text' })
  failReason: string;

  @Column({ comment: '进度', default: 0 })
  progress: number;

  @Column({ comment: '耗时(秒)', nullable: true })
  duration: number;

  @Column('simple-array', { nullable: true })
  processedImages: string[];

  @ManyToOne(() => MjBatchTaskEntity, (batchTask) => batchTask.subTasks)
  @JoinColumn({ name: 'batchTaskId' })
  batchTask: MjBatchTaskEntity;
}
