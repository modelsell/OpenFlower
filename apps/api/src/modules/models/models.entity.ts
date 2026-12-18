import { UserStatusEnum } from '../../common/constants/user.constant';
import { Column, Entity } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';

@Entity({ name: 'models' })
export class ModelsEntity extends BaseEntity {
  @Column({ comment: 'key模型类型 1: openai 2: 文心一言  3:清华智谱' })
  keyType: number;

  @Column({ comment: '模型名称' })
  modelName: string;

  @Column({ comment: '模型的key' })
  key: string;

  @Column({ comment: '模型的secret', default: null })
  secret: string;

  @Column({ comment: 'icon图标', nullable: true })
  icon: string;

  @Column({ comment: '显示排序', default: 100 })
  order: number;

  @Column({ comment: '模型描述', type: 'text', nullable: true })
  desc: string;

  @Column({ comment: '分类id', nullable: true })
  category_id: string;

  @Column({ comment: '部分模型的调用token', default: null })
  accessToken: string;

  @Column({ comment: '使用的状态: 0:禁用 1：启用', default: 1 })
  status: boolean;

  @Column({ comment: '绑定的模型是？' })
  model: string;

  @Column({ comment: 'key的状态: 1:有效   -1:被封号 -2: 错误的秘钥 -3: 余额使用完了', default: 1 })
  keyStatus: number;

  @Column({ comment: 'key权重', default: 1 })
  keyWeight: number;

  @Column({ comment: 'key的使用次数', default: 0 })
  useCount: number;

  @Column({ comment: 'key的已经使用的token数量', default: 0 })
  useToken: number;

  @Column({ comment: '模型支持的最大Token', default: 1000 })
  maxModelTokens: number;

  @Column({ comment: '模型设置的最大回复Token', default: 4096 })
  maxResponseTokens: number;

  @Column({ comment: '当前模型的代理地址', nullable: true })
  proxyUrl: string;

  @Column({ comment: '当前模型的超时时间单位s', default: 200 })
  timeout: number;

  @Column({ comment: '单词调用扣除的次数', default: 1 })
  deduct: number;

  @Column({
    comment: '扣除余额类型 mjDraw:艺术 model3:基础 model4:高级',
    default: 'model3',
    nullable: true,
    type: 'varchar',
    length: 255,
  })
  deductType: 'mjDraw' | 'model3' | 'model4';

  @Column({ comment: '备注信息', nullable: true })
  remark: string;

  @Column({ comment: '限制用户上下文最大次数', nullable: true })
  maxRounds: number;

  @Column({ comment: '是否是绘画key: 0:不是 1：是', default: 0 })
  isDraw: boolean;

  @Column({ comment: '是否是多模态: 0:不是 1：是', default: 0 })
  isMultimodal: boolean;

  @Column({ comment: '是否是任意多模态: 0:不是 1：是', default: 0 })
  isArbitraryMultimodal: boolean;

  // 是否可被用户看到
  @Column({ comment: '是否可被用户看到: 0:不是 1：是', default: 1 })
  isShow: '0' | '1';

  // 默认key defaultKey
  @Column({
    comment: '默认key: 0:不是 1：是',
    default: 0,
    type: 'varchar',
  })
  defaultKey: '0' | '1';

  @Column({
    comment: '小时限制调用次数 0不限制',
    nullable: true,
    default: 0,
  })
  hourLimit: number;

  @Column({
    comment: '自定义按照每多少个token扣除',
    default: 1000,
  })
  deductToken: number;
}
