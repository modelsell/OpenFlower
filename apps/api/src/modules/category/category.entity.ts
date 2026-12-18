import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToMany,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '@/common/entity/baseEntity';
import { chatToolEntity } from '../chatTool/entity/chatTool.entity';

@Entity('mj_categories')
export class CategoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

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

  @Column({
    type: 'varchar',
    length: 255,
    default: 'normal',
  })
  type: CateGory.type;

  @OneToMany(() => chatToolEntity, (chatTool) => chatTool.category)
  chatTools: chatToolEntity[];
}
