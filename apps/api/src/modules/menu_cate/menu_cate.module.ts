import { Module } from '@nestjs/common';
import { MenuCateController } from './menu_cate.controller';
import { MenuCateService } from './menu_cate.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MenuCateEntity } from './menu_cate.entity';
import { MenuEntity } from '../menu/menu.entity';

import { MenuService } from '../menu/menu.service';
import { MenuController } from '../menu/menu.controller';

@Module({
  imports: [TypeOrmModule.forFeature([MenuCateEntity, MenuEntity])],
  controllers: [MenuCateController, MenuController],
  providers: [MenuCateService, MenuService],
})
export class MenuCateModule {}
