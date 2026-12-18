import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'audio_voice' })
@Index('idx_audio_voice_owner_scope', ['userId', 'credentialScope'])
@Index('idx_audio_voice_owner_scope_upstream', ['userId', 'credentialScope', 'upstreamVoiceId'], { unique: true })
export class AudioVoiceEntity {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'int' }) userId: number;
  @Column({ type: 'varchar', length: 128 }) credentialScope: string;
  @Column({ type: 'boolean', default: false }) creationVerified: boolean;
  @Column({ type: 'varchar', length: 24 }) mode: string;
  @Column({ type: 'varchar', length: 256 }) name: string;
  @Column({ type: 'varchar', length: 128 }) serviceModel: string;
  @Column({ type: 'varchar', length: 128 }) targetModel: string;
  @Column({ type: 'varchar', length: 128, nullable: true }) provider: string;
  @Column({ type: 'varchar', length: 256, nullable: true }) upstreamVoiceId: string;
  @Column({ type: 'varchar', length: 1000, nullable: true }) sampleUrl: string;
  @Column({ type: 'varchar', length: 1000, nullable: true }) referenceAudioUrl: string;
  @Column({ type: 'longtext', nullable: true }) description: string;
  @Column({ type: 'varchar', length: 64, nullable: true }) language: string;
  @Column({ type: 'json', nullable: true }) metadata: Record<string, any>;
  @CreateDateColumn({ type: 'datetime', precision: 6 }) createdAt: Date;
  @UpdateDateColumn({ type: 'datetime', precision: 6 }) updatedAt: Date;
}
