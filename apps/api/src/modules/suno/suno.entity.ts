import { Entity, PrimaryGeneratedColumn, Column, DeleteDateColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { ApiProperty } from '@nestjs/swagger';
import { SunoMoodEntity } from './entity/suno_mood.entity';
import { SunoStyleEntity } from './entity/suno_style.entity';

@Entity({ name: 'suno' })
export class SunoEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ description: 'suno.ai的歌曲id' })
  @Column({ comment: 'suno.ai的歌曲id', nullable: true })
  sunoId: string;

  @ApiProperty({ description: '歌曲链接' })
  @Column({ comment: '歌曲链接', nullable: true })
  musicUrl: string;

  @ApiProperty({ description: '视频链接' })
  @Column({ comment: '视频链接', nullable: true })
  videoUrl: string;

  @Column({ comment: '任务ID', nullable: true })
  jobId: number;

  @ApiProperty({ description: '封面图' })
  @Column({ comment: '封面图大图', nullable: true })
  imageUrl: string;

  @Column({ comment: '模型版本 V2 V3', nullable: true, length: 64 })
  majorModelVersion: string;

  @Column({ comment: '模型名', nullable: true, length: 64 })
  modelName: string;

  @ApiProperty({ description: '风格名称' })
  @Column({ comment: '风格名称', nullable: true })
  categoryName: string;

  @ApiProperty({ description: '歌曲心情' })
  @Column({ comment: '歌曲心情', nullable: true })
  songMood: string;

  @ApiProperty({ description: '中文风格名称' })
  @Column({ comment: '中文风格名称', nullable: true })
  chnCatName: string;

  @ApiProperty({ description: '歌词' })
  @Column({ comment: '歌词', nullable: true, type: 'longtext' })
  lyrics: string;

  @Column({ comment: '是否推荐0: 默认不推荐 1: 推荐', nullable: true, default: 0 })
  rec: number;

  @ApiProperty({ description: '歌名' })
  @Column({ comment: '歌名', nullable: true })
  title: string;

  @Column({ comment: '提示词', nullable: true, type: 'longtext' })
  prompt: string;

  @ApiProperty({ description: '0未发布1已发布' })
  @Column({ comment: '0未发布1已发布', default: 0 })
  type: number; // 0 - Unpublished, 1 - Published

  @Column({ comment: '1: 等待中 2: 绘制中 3: 生成完成 4: 生成失败 5: 生成超时', default: 0 })
  status: number; // 0生成中1生成成功2生成失败

  @Column({ comment: '生成人id', nullable: true })
  userId: number;

  @Column({ type: 'varchar', length: 128, nullable: true, comment: '画布ID' })
  canvasId: string;

  @Column({ type: 'varchar', length: 64, nullable: true, comment: '画布节点ID' })
  canvasNodeId: string;

  @Column({ comment: '是否是纯音乐', default: false })
  instrumental: boolean;

  @Column({ comment: '是否是续写音乐', default: false })
  isContinue: boolean;

  @Column({ comment: '是否是合并后的音乐', default: false })
  isConcat: boolean;

  @Column({ comment: '创建时间', nullable: true })
  createdAt: Date;

  @Column({ comment: '更新时间', nullable: true })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;

  // 心情id
  @Column({ comment: '心情id', nullable: true })
  moodId: number;

  @ManyToOne(() => SunoMoodEntity)
  mood: SunoMoodEntity;

  @ManyToOne(() => SunoStyleEntity)
  style: SunoStyleEntity;

  // 风格id
  @Column({ comment: '风格id', nullable: true })
  styleId: number;
}
