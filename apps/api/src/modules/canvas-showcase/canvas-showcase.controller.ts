import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { CanvasShowcaseService } from './canvas-showcase.service';
import { ListCanvasShowcaseDto, AddCanvasShowcaseDto, UpdateCanvasShowcaseDto, SearchCanvasDto } from './dto/canvas-showcase.dto';

@Controller('canvas-showcase')
export class CanvasShowcaseController {
  constructor(private readonly canvasShowcaseService: CanvasShowcaseService) {}

  @Get('query')
  @ApiOperation({ summary: '管理端查询精选画布列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async query(@Query() query: ListCanvasShowcaseDto) {
    const { page = 1, pageSize = 10, type } = query;
    return this.canvasShowcaseService.list({ type }, Number(page), Number(pageSize));
  }

  @Post('add')
  @ApiOperation({ summary: '管理端添加精选画布' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async add(@Body() body: AddCanvasShowcaseDto) {
    return this.canvasShowcaseService.add(body);
  }

  @Put('update')
  @ApiOperation({ summary: '管理端更新精选画布' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async update(@Body() body: UpdateCanvasShowcaseDto) {
    return this.canvasShowcaseService.update(body.id, body);
  }

  @Delete('del')
  @ApiOperation({ summary: '管理端删除精选画布' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async del(@Body() body: { id: number }) {
    return this.canvasShowcaseService.del(body.id);
  }

  @Get('search-canvas')
  @ApiOperation({ summary: '搜索可添加的画布' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async searchCanvas(@Query() query: SearchCanvasDto) {
    return this.canvasShowcaseService.searchCanvas(query);
  }
}
