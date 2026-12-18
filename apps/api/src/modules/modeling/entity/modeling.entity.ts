import { Column, Entity } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';

@Entity({ name: 'modeling' })
export class ModelingEntity extends BaseEntity {
  @Column({
    comment: '模型',
    nullable: true,
    default: 'tripo3d',
  })
  model: string;

  @Column({ comment: '用户ID' })
  userId: number;

  @Column({ comment: '任务ID', nullable: true })
  jobId: string;

  @Column({ comment: '额外参数', nullable: true })
  extraParam: string;

  @Column({
    comment: '生成类型文字生模型图片生模型',
    nullable: true,
    type: 'enum',
    enum: ['text_to_model', 'image_to_model', 'multiview_to_model'],
  })
  type: Modeling.Tripo3dType;

  @Column({ comment: '描述词', type: 'longtext', nullable: true })
  prompt: string;

  @Column({ comment: '反向提示词', type: 'longtext', nullable: true })
  negative_prompt: string;

  @Column({ comment: '文字种子', type: 'text', nullable: true })
  text_seed: string;

  @Column({ comment: '模型种子', type: 'text', nullable: true })
  model_seed: string;

  @Column({ comment: '三方任务id,用来查询任务状态', nullable: true, default: 0 })
  task_id: string;

  @Column({ comment: '垫图图片基础地址', nullable: true })
  imgUrl: string;

  @Column({ comment: '当前生成任务的进度', nullable: true })
  progress: number;

  @Column({ comment: '当前生成任务的耗时', nullable: true })
  durationSpent: number;

  @Column({ comment: '任务结果的oss地址', nullable: true })
  filePath: string;

  @Column({ comment: '任务结果预览图的oss地址', nullable: true })
  imagePath: string;

  // 状态
  @Column({
    type: 'enum',
    comment: '状态',
    enum: ['queued', 'running', 'success', 'failed', 'cancelled', 'unknown', 'banned', 'expired'],
    nullable: true,
  })
  status: Modeling.Status;

  @Column({ comment: '是否推荐0: 默认不推荐 1: 推荐', nullable: true, default: 0 })
  rec: number;

  // 失败原因
  @Column({ comment: '失败原因', type: 'longtext', nullable: true })
  failed_reason: string;

  // 创建任务时间
  @Column({ comment: '创建任务时间', nullable: true })
  create_time: number;

  @Column({ comment: '原模型的task_id', nullable: true })
  draft_model_task_id: string;

  @Column({ comment: '正交投影或透视投影', nullable: true })
  orthographic_projection: boolean;

  @Column({ comment: '视图模型方向', nullable: true })
  mode: string;

  @Column({ comment: '原始文件', type: 'longtext', nullable: true })
  orginFiles: string;

  @Column({ comment: '模型版本', nullable: true })
  'model_version': string;

  @Column({ comment: '纹理', nullable: true })
  texture: boolean;

  @Column({ comment: '纹理种子', nullable: true })
  texture_seed: number;

  @Column({ comment: 'pbr', nullable: true })
  pbr: boolean;

  @Column({ comment: '最大面数', nullable: true })
  face_limit: number;
}
