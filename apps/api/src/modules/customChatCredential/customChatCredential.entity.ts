import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'user_custom_chat_credentials' })
@Index(['userId'], { unique: true })
export class CustomChatCredentialEntity extends BaseEntity {
  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 500 })
  baseUrl: string;

  @Column({ type: 'text' })
  encryptedApiKey: string;

  @Column({ type: 'varchar', length: 4, default: '' })
  apiKeyLastFour: string;

  @Column({ type: 'boolean', default: false })
  enabled: boolean;
}
