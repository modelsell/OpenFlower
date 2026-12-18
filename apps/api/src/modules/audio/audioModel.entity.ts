import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export type AudioMode = 'tts' | 'asr' | 'voice_clone' | 'voice_design' | 'audio_chat' | 'music';

@Entity({ name: 'audio_model_config' })
@Index('idx_audio_mode_visible_enabled_sort', ['mode', 'visible', 'enabled', 'sort'])
@Index('idx_audio_mode_model', ['mode', 'model'], { unique: true })
export class AudioModelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 24, comment: '音频模式: tts/asr/voice_clone/voice_design' })
  mode: AudioMode;

  @Column({ type: 'varchar', length: 128, comment: '上游模型标识' })
  model: string;

  @Column({ type: 'varchar', length: 128, comment: '前台展示名称' })
  displayName: string;

  @Column({ type: 'varchar', length: 128, default: '', comment: '模型提供方' })
  provider: string;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '图标 URL 或 LobeHub 标识' })
  icon: string;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '模型说明' })
  description: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: 0, comment: '单次基础价格，按积分类型计费' })
  price: number;

  @Column({ type: 'int', default: 0, comment: '排序，越小越靠前' })
  sort: number;

  @Column({ type: 'tinyint', default: 1, comment: '是否前台展示' })
  visible: number;

  @Column({ type: 'tinyint', default: 1, comment: '是否允许调用' })
  enabled: number;

  @Column({ type: 'varchar', length: 500, nullable: true, comment: '禁用原因' })
  disabledReason: string;

  @Column({ type: 'json', comment: '前台能力与表单配置' })
  capabilities: Record<string, any>;

  @CreateDateColumn({ type: 'datetime', precision: 6, name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime', precision: 6, name: 'updatedAt' })
  updatedAt: Date;
}
