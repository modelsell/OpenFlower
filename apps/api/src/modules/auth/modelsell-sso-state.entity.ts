import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'modelsell_sso_states' })
export class ModelsellSsoStateEntity extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'char', length: 64 })
  stateHash: string;

  @Column({ type: 'varchar', length: 512, default: '/home' })
  redirectPath: string;

  @Column({ type: 'datetime' })
  expiresAt: Date;

  @Column({ type: 'datetime', nullable: true })
  consumedAt: Date | null;
}
