import { Entity, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';
import * as dayjs from 'dayjs';

const dateTransformer = {
  from: (value: Date | number) => {
    if (!value) return value;
    if (typeof value === 'string') return dayjs(value).toDate();
    return dayjs(typeof value === 'number' ? value : value.getTime()).format('YYYY-MM-DD HH:mm:ss');
  },
  to: () => new Date(),
};

@Entity()
export class BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({
    type: 'datetime',
    length: 0,
    nullable: false,
    name: 'createdAt',
    comment: '创建时间',
    // transformer: dateTransformer,
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'datetime',
    length: 0,
    nullable: false,
    name: 'updatedAt',
    comment: '更新时间',
    transformer: dateTransformer,
  })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'datetime', length: 0, nullable: false, name: 'deletedAt', comment: '删除时间' })
  deletedAt: Date;
}
