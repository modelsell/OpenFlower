import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';
import { MenuEntity } from '../menu/menu.entity';

@Entity({ name: 'menu_cate' })
export class MenuCateEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @Column({ type: 'int', nullable: true })
  sort: number;

  @OneToMany(() => MenuEntity, (menu) => menu.menuCate)
  menus?: MenuEntity[];
}

export type MenuCateType = InstanceType<typeof MenuCateEntity>;

// 可选
export type MenuCatePartialType = Partial<MenuCateType>;
