import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'showcase' })
export class ShowcaseEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  image_url: string;

  @Column({ type: 'text' })
  description_cn: string;

  @Column({ type: 'text' })
  description_en: string;

  @Column({ type: 'varchar', length: 255 })
  category_code: string;

  @UpdateDateColumn()
  updated_at: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;
}
