import { Entity, PrimaryGeneratedColumn, Column, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { ApiProperty } from '@nestjs/swagger';

@Entity({ name: 'suno_mood' })
export class SunoMoodEntity extends BaseEntity {
  @Column({
    comment: '心情名',
  })
  name: string;

  @Column({
    comment: '心情封面',
  })
  image: string;

  @Column({
    comment: '对应单词',
  })
  word: string;
}
