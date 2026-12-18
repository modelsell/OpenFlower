import { Entity, Column, OneToMany, ManyToOne, ManyToMany } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { UserEntity } from '@/modules/user/user.entity';
import { CategoryEntity } from '@/modules/category/category.entity';

@Entity({ name: 'chat_tool' })
export class chatToolEntity extends BaseEntity {
  @ManyToOne(() => CategoryEntity, (category) => category.chatTools)
  category: CategoryEntity;

  @Column({
    type: 'int',
    comment: '分类id',
  })
  categoryId: number;

  @Column({
    type: 'text',
    comment: '内容 调教文案',
  })
  comment: string;

  @Column({
    type: 'json',
    comment: '配置',
  })
  form: ChatTool.FormType[];

  @Column({
    type: 'text',
    comment: '封面',
  })
  cover: string;

  @Column({
    type: 'text',
    comment: '标题',
  })
  title: string;

  @Column({
    type: 'int',
    comment: '排序',
  })
  sort: number;

  @Column({
    type: 'text',
    comment: '描述',
  })
  tips: string;

  @Column({
    type: 'int',
    comment: '状态',
  })
  status: 0 | 1;

  //最小1 最大5
  @Column({
    type: 'int',
    comment: '回复条数',
    default: 1,
  })
  replyCount: number;

  // 最小0  最大1
  @Column({
    type: 'float',
    comment: '词汇属性',
  })
  wordAttribute: number; //frequency_penalty -2.0 和 2.0 之间的数字。正值会根据新标记在文本中的现有频率对其进行惩罚，从而降低模型逐字重复同一行的可能性。 查看有关频率和存在惩罚的更多信息。

  // 最小0  最大1
  @Column({
    type: 'float',
    comment: '随机属性',
  })
  randomAttribute: number; //temperature 使用什么采样温度，介于 0 和 2 之间。较高的值（如 0.8）将使输出更加随机，而较低的值（如 0.2）将使输出更加集中和确定。 我们通常建议改变这个或top_p但不是两者。

  // 最小0  最大1
  @Column({
    type: 'float',
    comment: '话题属性',
  })
  topicAttribute: number; //presence_penalty -2.0 和 2.0 之间的数字。正值会根据到目前为止是否出现在文本中来惩罚新标记，从而增加模型谈论新主题的可能性。 查看有关频率和存在惩罚的更多信息。
}
