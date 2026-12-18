import { UserStatusEnum } from '../../common/constants/user.constant';
import { Check, Column, Entity, JoinColumn, OneToMany, OneToOne, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';

@Entity({ name: 'midjourney' })
export class MidjourneyEntity extends BaseEntity {
  @Column({
    comment: '模型',
    nullable: true,
    default: 'MJ',
  })
  model: string;

  @Index()
  @Column({ comment: '用户ID' })
  userId: number;

  @Column({ type: 'varchar', length: 128, nullable: true, comment: '画布ID' })
  canvasId: string;

  @Column({ type: 'varchar', length: 64, nullable: true, comment: '画布节点ID' })
  canvasNodeId: string;

  @Column({ comment: '任务ID', nullable: true })
  jobId: number;

  @Column({ comment: '额外参数', nullable: true })
  extraParam: string;

  @Column({ comment: '绘画描述词', type: 'mediumtext', nullable: true })
  prompt: string;

  @Column({ comment: '垫图图片基础地址', nullable: true })
  imgUrl: string;

  @Column({ comment: '垫图图片 + 绘画描述词 + 额外参数 = 完整的prompt', type: 'mediumtext', nullable: true })
  fullPrompt: string;

  @Column({ comment: '随机产生的绘画ID用于拿取比对结果' })
  randomDrawId: string;

  @Column({ comment: '当前绘制任务的进度', nullable: true })
  progress: number;

  @Column({ comment: '当前绘制任务的耗时', nullable: true })
  durationSpent: number;

  @Index()
  @Column({ comment: '当前绘制任务的状态' })
  status: number;

  @Column({ comment: 'mj绘画的动作、绘图、放大、变幻、图生图' })
  action: string;

  @Column({ comment: '一组图片的第几张、放大或者变幻的时候需要使用', nullable: true })
  orderId: number;

  @Index()
  @Column({ comment: '是否推荐0: 默认不推荐 1: 推荐', nullable: true, default: 0 })
  rec: number;

  @Index()
  @Column({ comment: '绘画的ID每条不一样', nullable: true })
  message_id: string;

  @Column({ comment: '分类id', nullable: true })
  category_id: string;

  @Column({ comment: '对图片放大或者变体的ID', nullable: true })
  custom_id: string;

  @Column({ comment: '图片信息尺寸', nullable: true, type: 'text' })
  fileInfo: string;

  @Column({ comment: '扩展参数', nullable: true, type: 'longtext' })
  extend: string;

  @Column({ comment: '是否删除 0: 未删除 1: 已删除', nullable: true, default: 0 })
  isDelete: number;

  @Column({ comment: '是否存入了图片到配置的储存项 配置了则存储 不配置地址则是源地址', default: true })
  isSaveImg: boolean;

  @Column({ comment: 'mj绘图成功返回的数据', nullable: true, type: 'text' })
  messageInfo: string;

  @Column({ comment: '通过什么通道生成的图片', nullable: true })
  channelType: string;

  @Column({ comment: '种子ID', nullable: true })
  seed_id: string;

  @Column({ comment: '中文prompt', nullable: true, type: 'mediumtext' })
  chinese_prompt: string;

  @Column({
    comment: '失败原因',
    nullable: true,
    type: 'text',
  })
  failedReason: string;

  @Column({
    comment: 'Flux的模式',
    nullable: true,
  })
  mode: string;

  @Column({
    comment: 'Flux的版本',
    nullable: true,
  })
  version: string;

  @Column({
    comment: '比例',
    nullable: true,
  })
  scale: string;

  @Column({
    comment: '图片尺寸（seedream模型使用）',
    nullable: true,
  })
  size: string;

  @Column({
    comment: '参考图片数组（seedream模型使用）',
    nullable: true,
    type: 'longtext',
  })
  image: string;
}
