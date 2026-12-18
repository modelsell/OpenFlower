import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entity/baseEntity';
import { MenuCateEntity } from '../menu_cate/menu_cate.entity';

@Entity({ name: 'menu' })
export class MenuEntity extends BaseEntity {
  @Column({ comment: '菜单名称', length: 64, default: null })
  menuName: string;

  @Column({ comment: '菜单路径、跳转的系统路径', length: 64 })
  menuPath: string;

  @Column({ comment: '菜单图标 icon图标名称' })
  menuIcon: string;

  @Column({ comment: '工具箱图片', nullable: true })
  menuImg: string;

  @Column({ comment: '工具箱介绍', nullable: true })
  menuDesc: string;

  @Column({ comment: '菜单文字提示信息' })
  menuTipText: string;

  @Column({ comment: '菜单类型： 系统预设|自定义菜单', default: 1 })
  menuType: number;

  @Column({ comment: '菜单平台： 0：移动端 1：pc端', default: 1 })
  menuPlatform: number;

  @Column({ comment: '是否是工具箱菜单： 0：否 1：是', default: 0 })
  isToolbox: boolean;

  @Column({ comment: '是否工具箱置顶： 0：否 1：是', default: 0 })
  isToolTop: boolean;

  @Column({ comment: '菜单加载地址： 系统菜单|自定义菜单', default: null })
  menuIframeUrl: string;

  @Column({ comment: '排序ID', default: 100 })
  order: number;

  @Column({ comment: '是否显示 1：是|0：不是', default: 1 })
  isShow: boolean;

  @Column({ comment: '是否跳转到新窗口 0不跳转 1跳转 仅设置为iframe窗口时候有效', default: 0 })
  isJump: boolean;

  @Column({ comment: '是否权限 登录才可以访问', default: 0 })
  isNeedAuth: boolean;

  // 分类id
  @ManyToOne(() => MenuCateEntity, (menuCate) => menuCate.menus)
  @JoinColumn({ name: 'menuCateId' })
  menuCate?: MenuCateEntity;

  @Column({ comment: '分类id', default: null })
  menuCateId?: number;
  @Column({ comment: '右上角徽标', default: null, length: 2 })
  badge: string;

  @Column({ comment: '徽标颜色', default: '#ffffff' })
  badgeColor: string;
}
