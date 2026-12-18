import { Entity, PrimaryGeneratedColumn, Column, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { ApiProperty } from '@nestjs/swagger';

@Entity({ name: 'suno_style' })
export class SunoStyleEntity extends BaseEntity {
  @Column({
    comment: '风格名',
  })
  name: string;

  @Column({
    comment: '风格封面',
  })
  image: string;

  @Column({
    comment: '对应单词',
  })
  word: string;
}
