import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'modelsell_identities' })
@Index(['userId', 'issuerOrigin'], { unique: true })
export class ModelsellIdentityEntity extends BaseEntity {
  @Column({ type: 'int' })
  userId: number;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  modelsellUserId: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  issuerOrigin: string;

  @Column({ type: 'varchar', length: 64, default: '' })
  verifiedEmail: string;
}
