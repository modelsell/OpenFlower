import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';

@Entity({ name: 'activation_code' })
export class ActivationCodeEntity extends BaseEntity {
  @Column({ length: 32, unique: true, comment: '激活码' })
  code: string;

  @Column({ default: 1, comment: '可使用总次数' })
  totalCount: number;

  @Column({ default: 0, comment: '已使用次数' })
  usedCount: number;

  @Column({ default: 1, comment: '状态 1:有效 0:无效' })
  status: number;

  @Column({ length: 128, nullable: true, comment: '批次名称/备注' })
  batchName: string;

  @Column({ type: 'datetime', nullable: true, comment: '过期时间' })
  expirationTime: Date;

  @Column({ nullable: true, comment: '创建者用户ID，null表示admin创建' })
  @Index()
  creatorUserId: number;

  @Column({ nullable: true, comment: '使用者用户ID' })
  usedByUserId: number;

  @Column({ length: 64, nullable: true, comment: '使用者用户名' })
  usedByUsername: string;

  @Column({ type: 'int', nullable: true, unique: true })
  taskUserId: number;

  @Column({ type: 'varchar', length: 512, nullable: true })
  taskEvidence: string;

  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  taskEvidenceHash: string;

  @Column({ type: 'int', nullable: true })
  taskReviewerId: number;
}
