import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('enhanced_video_owner')
export class EnhancedVideoOwner {
  @PrimaryColumn({ type: 'varchar', length: 128 }) jobId: string;
  @Column({ type: 'int' }) userId: number;
}
