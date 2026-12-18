import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type FindManyOptions, type FindOneOptions } from 'typeorm';
import { MenuCateEntity, MenuCateType, MenuCatePartialType } from './menu_cate.entity';
import { MenuEntity } from '../menu/menu.entity';

@Injectable()
export class MenuCateService {
  constructor(
    @InjectRepository(MenuCateEntity)
    private readonly menuCateEntity: Repository<MenuCateEntity>,
    @InjectRepository(MenuEntity)
    private readonly MenuEntity: Repository<MenuEntity>,
  ) {}

  async add(data: MenuCatePartialType) {
    const { name } = data;
    const menuCate = await this.findOne({ name });
    if (menuCate) {
      throw new HttpException('分类已存在', HttpStatus.BAD_REQUEST);
    } else {
      return await this.menuCateEntity.save(data);
    }
  }

  async update(id: number, data: MenuCatePartialType) {
    const info = await this.menuCateEntity.findOne({
      where: {
        id,
      },
    });
    if (!info) {
      throw new HttpException('分类不存在', HttpStatus.BAD_REQUEST);
    }
    return await this.menuCateEntity.update({ id }, data);
  }

  async findOne(query: MenuCatePartialType) {
    const { name } = query;
    return await this.menuCateEntity.findOne({
      where: {
        name,
      },
    });
  }

  async list(query: MenuCatePartialType, page = 1, pageSize = 10, relevance = false) {
    const queryBuilder = this.menuCateEntity
      .createQueryBuilder('menu_cate')
      .addOrderBy('menu_cate.sort', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    relevance && queryBuilder.leftJoinAndSelect('menu_cate.menus', 'menus').addOrderBy('menus.order', 'ASC');

    const [rows, count] = await queryBuilder.getManyAndCount();
    return { rows, count };
  }

  async del(params: MenuCatePartialType) {
    const { id } = params;
    if (!id) {
      throw new HttpException('缺失必要参数!', HttpStatus.BAD_REQUEST);
    }
    const count = await this.MenuEntity.count({ where: { menuCateId: id } });
    if (count) {
      throw new HttpException('请先删除该分类下的菜单!', HttpStatus.BAD_REQUEST);
    }
    const res = await this.menuCateEntity.delete({ id });
    return res;
  }
}
