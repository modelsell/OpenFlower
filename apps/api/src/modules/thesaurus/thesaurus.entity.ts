import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';

@Entity({ name: 'thesaurus' })
export class ThesaurusEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  enKeyword: string;

  @Column({ type: 'varchar', length: 255 })
  cnKeyword: string;

  @Column({ type: 'varchar', length: 255 })
  category: string;

  @Column({ type: 'text' })
  image: string;

  @Column({ type: 'int', nullable: true, default: 0 })
  sort: number;

  @Column({ type: 'tinyint', nullable: true, default: 0 })
  status: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt: Date;
}
