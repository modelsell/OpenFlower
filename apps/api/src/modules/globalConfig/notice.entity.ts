import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'notice' })
export class NoticeEntity extends BaseEntity {
  @Column({ length: 255, comment: '配置名称', nullable: true })
  configKey: string;

  @Column({ type: 'longtext', comment: '配置内容', nullable: true })
  configVal: string;
}
