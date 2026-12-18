import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'canvas_assets' })
export class CanvasAssetEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 16 })
  @Index()
  type: 'image' | 'video' | 'text' | 'audio';

  @Column({ type: 'varchar', length: 16, nullable: true })
  @Index()
  category: 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop' | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  coverUrl: string;

  @Column({ type: 'varchar', length: 16, nullable: true })
  @Index()
  nodeType: 'text' | 'image' | 'video' | 'music' | 'audio' | null;

  @Column({ type: 'int' })
  @Index()
  ownerId: number;

  @Column({ type: 'int', nullable: true })
  @Index()
  teamId: number | null;

  @Column({ type: 'tinyint', default: 0 })
  @Index()
  isPublic: number;

  @Column({ type: 'text', nullable: true })
  tagsJson: string | null;

  @Column({ type: 'text', nullable: true })
  sourceJson: string | null;

  @Column({ type: 'int', default: 0 })
  usageCount: number;

  @Column({ type: 'datetime', nullable: true })
  @Index()
  lastUsedAt: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  sourceNodeId: string | null;

  @Column({ type: 'int', nullable: true })
  projectId: number | null;
}
