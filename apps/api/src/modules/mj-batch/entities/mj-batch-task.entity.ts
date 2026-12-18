import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';
import { MjBatchSubTaskEntity } from './mj-batch-sub-task.entity';

@Entity({ name: 'mj_batch_task' })
export class MjBatchTaskEntity extends BaseEntity {
  @Column({ comment: '用户ID' })
  userId: number;

  @Column({ comment: '任务名称' })
  name: string;

  @Column({ comment: '基础提示词', type: 'text' })
  basePrompt: string;

  @Column({ comment: '优化提示词', type: 'text' })
  optimizePrompt: string;

  @Column({ comment: '计划数量' })
  planCount: number;

  @Column({ comment: 'MJ速度类型' })
  mjType: string;

  @Column({ comment: '更多参数', type: 'text' })
  moreParams: string;

  @Column({ comment: '已完成数量', default: 0 })
  finishedCount: number;

  @Column({ comment: '失败数量', default: 0 })
  failedCount: number;

  @Column({ comment: '任务状态: 1待执行 2执行中 3已完成 4已取消', default: 1 })
  status: number;

  @Column({ comment: '打包下载地址', nullable: true })
  downloadUrl: string;

  @Column({ comment: '任务备注信息', nullable: true })
  remark: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, comment: '消耗的算力数量' })
  costAmount: number;

  @Column({ type: 'varchar', length: 50, default: 'points', comment: '算力类型' })
  costType: string;

  @OneToMany(() => MjBatchSubTaskEntity, (subTask) => subTask.batchTask)
  subTasks: MjBatchSubTaskEntity[];
}
