import { AddMenuCateDto, listMenuCateDto, type UpdateMenuCateDto } from './dto/menu_cate.dto';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { MenuCateService } from './menu_cate.service';

@Controller('menu_cate')
export class MenuCateController {
  constructor(private readonly menuCateService: MenuCateService) {}

  @Get('query')
  @ApiOperation({ summary: '管理端查询菜单列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  queryMenu(@Query() query: listMenuCateDto) {
    const { page, pageSize } = query;
    return this.menuCateService.list({}, page, pageSize);
  }

  @Post('add')
  @ApiOperation({ summary: '管理端添加菜单' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  add(@Body() body: AddMenuCateDto) {
    return this.menuCateService.add(body);
  }
  @Delete('del')
  @ApiOperation({ summary: '管理端删除菜单' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  del(@Body() body: { id: number }) {
    return this.menuCateService.del(body);
  }

  @Put('update')
  @ApiOperation({ summary: '管理端更新菜单' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  update(@Body() body: UpdateMenuCateDto) {
    return this.menuCateService.update(body.id, body);
  }

  @Get('list')
  @ApiOperation({ summary: '用户端查询菜单列表' })
  menuListFront() {
    return this.menuCateService.list({}, 1, 100, true);
  }
}
