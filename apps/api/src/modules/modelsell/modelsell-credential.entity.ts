import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'user_modelsell_credentials' })
@Index(['userId'], { unique: true })
export class ModelsellCredentialEntity extends BaseEntity {
  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 500, default: 'https://www.modelsell.com' })
  baseUrl: string;

  @Column({ type: 'text' })
  encryptedApiKey: string;

  @Column({ type: 'varchar', length: 4, default: '' })
  apiKeyLastFour: string;

  @Column({ type: 'boolean', default: false })
  enabled: boolean;

  @Column({ type: 'varchar', length: 32, default: 'manual' })
  source: 'manual' | 'modelsell_sso';

  @Column({ type: 'varchar', length: 128, default: '' })
  supplierGroup: string;

  @Column({ type: 'text', nullable: true })
  encryptedManagementToken: string | null;

  @Column({ type: 'int', default: 0 })
  managementWorkspaceId: number;
}
